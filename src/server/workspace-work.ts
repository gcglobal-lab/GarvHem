import "server-only";
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { ActionContext } from "@/lib/action";
import { audit } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { conflict, forbiddenError, invalid, notFound } from "@/lib/errors";
import { addDaysISO, formatISODate, fromDbDate, toDbDate } from "@/lib/time";
import type {
  workspaceMessageSchema,
  workspaceReportSchema,
  workspaceTaskSchema,
  workspaceTaskStatusSchema,
} from "@/lib/validators/workspaces";
import { notify, notifyWithEmail } from "./notifications";
import { companyToday, workspaceAccess, type WorkspaceAccess } from "./workspaces";

/*
 * Everything a client can read goes through this file. Employees appear by their seat's code name only;
 * a real name is added solely when `access.as` is ADMIN.
 */

const clientUserIds = async (workspaceId: string) =>
  (await db.workspaceMember.findMany({ where: { workspaceId }, select: { userId: true } })).map(
    (m) => m.userId,
  );

/* ── Team ─────────────────────────────────────────────────────────────────── */

export async function workspaceTeam(access: WorkspaceAccess) {
  const today = await companyToday();
  const seats = await db.seat.findMany({
    where: { workspaceId: access.id, endedAt: null },
    orderBy: { code: "asc" },
    include: {
      user: { select: { name: true } },
      reports: { where: { workDate: toDbDate(today) }, select: { id: true } },
      tasks: {
        where: { status: { not: "DONE" } },
        orderBy: { updatedAt: "desc" },
        select: { title: true, status: true },
      },
    },
  });
  return seats.map((s) => ({
    id: s.id,
    code: s.code,
    title: s.title,
    contractType: s.contractType,
    vacant: s.userId === null,
    isMe: s.id === access.seat?.id,
    realName: access.as === "ADMIN" ? (s.user?.name ?? null) : null,
    reportedToday: s.reports.length > 0,
    openTasks: s.tasks.length,
    workingOn: s.tasks.find((t) => t.status === "IN_PROGRESS")?.title ?? null,
  }));
}
export type TeamSeat = Awaited<ReturnType<typeof workspaceTeam>>[number];

/* ── Tasks ────────────────────────────────────────────────────────────────── */

export async function workspaceTasks(access: WorkspaceAccess, filter: { seatId?: string } = {}) {
  const today = await companyToday();
  const where = { workspaceId: access.id, ...(filter.seatId ? { seatId: filter.seatId } : {}) };
  const include = { seat: { select: { id: true, code: true } } } as const;
  const [open, done] = await Promise.all([
    db.workspaceTask.findMany({
      where: { ...where, status: { not: "DONE" } },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      take: 300,
      include,
    }),
    db.workspaceTask.findMany({
      where: { ...where, status: "DONE" },
      orderBy: { completedAt: "desc" },
      take: 40,
      include,
    }),
  ]);
  return [...open, ...done].map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate ? fromDbDate(t.dueDate) : null,
    overdue: Boolean(t.dueDate && t.status !== "DONE" && fromDbDate(t.dueDate) < today),
    seat: t.seat,
    canMove: access.as !== "TEAM" || t.seat?.id === access.seat?.id,
  }));
}
export type WorkspaceTaskRow = Awaited<ReturnType<typeof workspaceTasks>>[number];

export async function workspaceStats(access: WorkspaceAccess) {
  const where = { workspaceId: access.id, ...(access.seat ? { seatId: access.seat.id } : {}) };
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const [groups, doneThisWeek] = await Promise.all([
    db.workspaceTask.groupBy({ by: ["status"], where, _count: true }),
    db.workspaceTask.count({ where: { ...where, status: "DONE", completedAt: { gte: weekAgo } } }),
  ]);
  const n = (s: string) => groups.find((g) => g.status === s)?._count ?? 0;
  return { todo: n("TODO"), inProgress: n("IN_PROGRESS"), inReview: n("IN_REVIEW"), doneThisWeek };
}

async function writable(user: CurrentUser, workspaceId: string) {
  const access = await workspaceAccess(user, workspaceId);
  if (access.ended) throw conflict("This client has been terminated. Reactivate it first.");
  return access;
}

export async function saveWorkspaceTask(input: z.output<typeof workspaceTaskSchema>, ctx: ActionContext) {
  const { id, workspaceId, dueDate, ...rest } = input;
  const access = await writable(ctx.user, workspaceId);
  if (access.as === "TEAM") throw forbiddenError(); // clients and admins hand out work
  const before = id ? await db.workspaceTask.findFirst({ where: { id, workspaceId } }) : null;
  if (id && !before) throw notFound("Task");
  const seat = rest.seatId
    ? await db.seat.findFirst({ where: { id: rest.seatId, workspaceId, endedAt: null } })
    : null;
  if (rest.seatId && !seat) throw invalid("Pick someone on this team.", { seatId: "Not on this team" });
  const data = { ...rest, dueDate: dueDate ? toDbDate(dueDate) : null };
  if (id) await db.workspaceTask.update({ where: { id }, data });
  else await db.workspaceTask.create({ data: { ...data, workspaceId, createdById: ctx.user.id } });
  if (seat?.userId && seat.id !== before?.seatId)
    await notify([seat.userId], {
      kind: "workspace.task",
      title: `New task: ${rest.title}`,
      body: access.clientName,
      href: `/portal/w/${workspaceId}/tasks`,
    });
}

export async function setWorkspaceTaskStatus(
  input: z.output<typeof workspaceTaskStatusSchema>,
  ctx: ActionContext,
) {
  const task = await db.workspaceTask.findUnique({ where: { id: input.id } });
  if (!task) throw notFound("Task");
  const access = await writable(ctx.user, task.workspaceId);
  if (access.as === "TEAM" && task.seatId !== access.seat?.id) throw forbiddenError();
  if (task.status === input.status) return;
  await db.workspaceTask.update({
    where: { id: task.id },
    data: { status: input.status, completedAt: input.status === "DONE" ? new Date() : null },
  });
  if (access.as === "TEAM" && (input.status === "DONE" || input.status === "IN_REVIEW"))
    await notify(await clientUserIds(task.workspaceId), {
      kind: "workspace.task_status",
      title: `${access.seat?.code} ${input.status === "DONE" ? "finished" : "sent for review"}: ${task.title}`,
      href: `/portal/w/${task.workspaceId}/tasks`,
    });
}

export async function deleteWorkspaceTask(id: string, ctx: ActionContext) {
  const task = await db.workspaceTask.findUnique({ where: { id } });
  if (!task) throw notFound("Task");
  const access = await writable(ctx.user, task.workspaceId);
  if (access.as === "TEAM") throw forbiddenError();
  await db.$transaction(async (tx) => {
    await tx.workspaceTask.delete({ where: { id } });
    await audit(
      {
        action: "workspace.task_delete",
        actorId: ctx.user.id,
        targetType: "Workspace",
        targetId: task.workspaceId,
        before: { title: task.title, status: task.status },
        meta: ctx.meta,
      },
      tx,
    );
  });
}

/* ── Daily work reports ───────────────────────────────────────────────────── */

const REPORTS_PER_PAGE = 20;

export async function workspaceReports(
  access: WorkspaceAccess,
  f: { seatId?: string; page?: number; take?: number } = {},
) {
  // Employees read their own seat's reports, including a predecessor's: that is the handover.
  const seatId = access.seat?.id ?? f.seatId;
  const where: Prisma.WorkspaceReportWhereInput = {
    workspaceId: access.id,
    ...(seatId ? { seatId } : {}),
  };
  const take = f.take ?? REPORTS_PER_PAGE;
  const [rows, total] = await Promise.all([
    db.workspaceReport.findMany({
      where,
      orderBy: [{ workDate: "desc" }, { createdAt: "desc" }],
      skip: ((f.page ?? 1) - 1) * take,
      take,
      include: { seat: { select: { code: true, title: true } }, author: { select: { name: true } } },
    }),
    db.workspaceReport.count({ where }),
  ]);
  const ids = [...new Set(rows.flatMap((r) => r.taskIds))];
  const tasks = ids.length
    ? await db.workspaceTask.findMany({
        where: { id: { in: ids }, workspaceId: access.id },
        select: { id: true, title: true, status: true },
      })
    : [];
  return {
    pages: Math.max(1, Math.ceil(total / take)),
    rows: rows.map((r) => ({
      id: r.id,
      code: r.seat.code,
      title: r.seat.title,
      realName: access.as === "ADMIN" ? (r.author?.name ?? null) : null,
      workDate: fromDbDate(r.workDate),
      summary: r.summary,
      hours: r.hours === null ? null : Number(r.hours),
      blockers: r.blockers,
      nextPlan: r.nextPlan,
      tasks: tasks.filter((t) => r.taskIds.includes(t.id)),
    })),
  };
}
export type WorkspaceReportRow = Awaited<ReturnType<typeof workspaceReports>>["rows"][number];

/** Today and yesterday stay open, so a night shift can report after midnight. */
export async function reportDates() {
  const today = await companyToday();
  return [today, addDaysISO(today, -1)];
}

export async function saveWorkspaceReport(input: z.output<typeof workspaceReportSchema>, ctx: ActionContext) {
  const { workspaceId, workDate, taskIds, ...rest } = input;
  const access = await writable(ctx.user, workspaceId);
  const { seat } = access;
  if (!seat) throw forbiddenError();
  if (!(await reportDates()).includes(workDate)) throw invalid("Reports can be sent for today or yesterday.");
  const own = await db.workspaceTask.findMany({
    where: { id: { in: taskIds }, workspaceId, seatId: seat.id },
    select: { id: true },
  });
  const key = { seatId_workDate: { seatId: seat.id, workDate: toDbDate(workDate) } };
  const existing = await db.workspaceReport.findUnique({ where: key });
  if (existing && existing.authorId !== ctx.user.id)
    throw conflict("A report for that day was already sent under this code name.");
  const data = { ...rest, taskIds: own.map((t) => t.id) };
  await db.workspaceReport.upsert({
    where: key,
    create: {
      ...data,
      workspaceId,
      seatId: seat.id,
      authorId: ctx.user.id,
      workDate: toDbDate(workDate),
    },
    update: data,
  });
  if (!existing)
    await notifyWithEmail(await clientUserIds(workspaceId), {
      kind: "workspace.report",
      title: `${seat.code} sent the daily report for ${formatISODate(workDate, "d MMM")}`,
      body: rest.summary,
      href: `/portal/w/${workspaceId}/reports`,
    });
  return { updated: existing !== null };
}

/* ── Messages ─────────────────────────────────────────────────────────────── */

const MESSAGE_PAGE = 50;

export async function workspaceMessages(
  access: WorkspaceAccess,
  user: CurrentUser,
  q: { after?: number; before?: number; take?: number } = {},
) {
  const rows = await db.workspaceMessage.findMany({
    where: {
      workspaceId: access.id,
      // A little overlap: a message can commit just after one with a higher number.
      ...(q.after !== undefined ? { seq: { gt: q.after - 20 } } : {}),
      ...(q.before !== undefined ? { seq: { lt: q.before } } : {}),
    },
    orderBy: { seq: "desc" },
    take: q.take ?? MESSAGE_PAGE,
    include: { seat: { select: { code: true } }, author: { select: { name: true } } },
  });
  const who = (m: (typeof rows)[number]) => {
    if (m.side === "TEAM") return m.seat?.code ?? "Team";
    return m.side === "GARVHEM" ? "GARVHEM" : (m.authorName ?? "Client");
  };
  return rows.reverse().map((m) => ({
    seq: m.seq,
    side: m.side,
    who: who(m),
    realName: access.as === "ADMIN" && m.side !== "CLIENT" ? (m.author?.name ?? null) : null,
    mine: m.authorId === user.id,
    body: m.body,
    createdAt: m.createdAt.toISOString(),
  }));
}
export type WorkspaceMessageRow = Awaited<ReturnType<typeof workspaceMessages>>[number];

export async function sendWorkspaceMessage(
  input: z.output<typeof workspaceMessageSchema>,
  ctx: ActionContext,
) {
  const access = await writable(ctx.user, input.workspaceId);
  await db.workspaceMessage.create({
    data: {
      workspaceId: access.id,
      side: access.as === "ADMIN" ? "GARVHEM" : access.as,
      authorId: ctx.user.id,
      seatId: access.seat?.id ?? null,
      authorName: access.as === "CLIENT" ? ctx.user.name : null,
      body: input.body,
    },
  });
  return workspaceMessages(access, ctx.user);
}

export async function markWorkspaceRead(input: { workspaceId: string; seq: number }, ctx: ActionContext) {
  await workspaceAccess(ctx.user, input.workspaceId);
  const key = { workspaceId: input.workspaceId, userId: ctx.user.id };
  await db.workspaceRead.upsert({
    where: { workspaceId_userId: key },
    create: { ...key, lastSeq: input.seq },
    update: { lastSeq: input.seq },
  });
}

/** Unread messages, capped: the badge only ever shows 99+. */
export async function unreadMessages(userId: string, workspaceId: string) {
  const read = await db.workspaceRead.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { lastSeq: true },
  });
  return db.workspaceMessage.count({
    where: {
      workspaceId,
      seq: { gt: read?.lastSeq ?? 0 },
      OR: [{ authorId: null }, { authorId: { not: userId } }],
    },
    take: 100,
  });
}
