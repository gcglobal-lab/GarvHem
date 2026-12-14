import "server-only";
import { cache } from "react";
import type { z } from "zod";
import type { ActionContext } from "@/lib/action";
import { audit } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/guards";
import { revokeAllSessions } from "@/lib/auth/session";
import { db, lock, type Tx } from "@/lib/db";
import { conflict, invalid, notFound } from "@/lib/errors";
import { addDaysISO, fromDbDate, toDbDate, workDateOf } from "@/lib/time";
import type {
  addMemberSchema,
  addSeatSchema,
  assignSeatSchema,
  ContractTypeName,
  createWorkspaceSchema,
  moveSeatSchema,
  updateMemberSchema,
  updateSeatSchema,
  updateWorkspaceSchema,
} from "@/lib/validators/workspaces";
import { notify } from "./notifications";
import { getSettings } from "./settings";
import { createUser, setUserActive } from "./users";

/* ── Access ───────────────────────────────────────────────────────────────── */

export type WorkspaceAccess = {
  id: string;
  clientName: string;
  projectName: string;
  contractType: ContractTypeName;
  ended: boolean;
  /** How the viewer is here. Only ADMIN may ever see an employee's real name. */
  as: "ADMIN" | "CLIENT" | "TEAM";
  seat: { id: string; code: string } | null;
};

const load = cache((id: string, userId: string) =>
  db.workspace.findUnique({
    where: { id },
    include: {
      seats: { where: { userId, endedAt: null }, select: { id: true, code: true } },
      members: { where: { userId }, select: { id: true } },
    },
  }),
);

/** The one gate into a workspace. Answers 404, so ids reveal nothing. */
export async function workspaceAccess(user: CurrentUser, id: string): Promise<WorkspaceAccess> {
  const w = await load(id, user.id);
  if (!w) throw notFound("Workspace");
  const seat = w.seats[0] ?? null;
  let as: WorkspaceAccess["as"];
  if (user.permissions.has("workspaces.manage")) as = "ADMIN";
  else if (w.endedAt) throw notFound("Workspace");
  else if (w.members.length) as = "CLIENT";
  else if (seat) as = "TEAM";
  else throw notFound("Workspace");
  return {
    id: w.id,
    clientName: w.clientName,
    projectName: w.projectName,
    contractType: w.contractType,
    ended: w.endedAt !== null,
    as,
    seat: as === "TEAM" ? seat : null,
  };
}

/** The base a client or employee lands on after login. */
export const homeWorkspaceId = cache(async (userId: string): Promise<string | null> => {
  const w = await db.workspace.findFirst({
    where: { endedAt: null, OR: [{ members: { some: { userId } } }, { seats: { some: { userId } } }] },
    select: { id: true },
  });
  return w?.id ?? null;
});

/** Today in the company timezone. */
export async function companyToday() {
  const { company } = await getSettings();
  return workDateOf(new Date(), company.timezone);
}

/* ── The admin's map of clients and their people ──────────────────────────── */

export async function clientMap() {
  const today = await companyToday();
  const yesterday = addDaysISO(today, -1);
  const [workspaces, taskGroups, reports, bench] = await Promise.all([
    db.workspace.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        members: {
          orderBy: { createdAt: "asc" },
          include: {
            user: { select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true } },
          },
        },
        seats: {
          where: { endedAt: null },
          orderBy: { code: "asc" },
          include: { user: { select: { id: true, name: true, email: true, isActive: true } } },
        },
      },
    }),
    db.workspaceTask.groupBy({
      by: ["workspaceId", "seatId", "status"],
      where: { workspace: { endedAt: null } },
      _count: true,
    }),
    db.workspaceReport.findMany({
      where: { workDate: { gte: toDbDate(yesterday) } },
      select: { seatId: true, workDate: true },
    }),
    db.user.findMany({
      where: { isActive: true, role: { in: ["EMPLOYEE", "MANAGER"] }, seat: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, designation: true },
    }),
  ]);
  const count = (match: (g: (typeof taskGroups)[number]) => boolean) =>
    taskGroups.filter(match).reduce((n, g) => n + g._count, 0);
  const reportOf = (seatId: string): "today" | "yesterday" | null => {
    const dates = reports.filter((r) => r.seatId === seatId).map((r) => fromDbDate(r.workDate));
    if (dates.includes(today)) return "today";
    return dates.includes(yesterday) ? "yesterday" : null;
  };
  return {
    bench,
    clients: workspaces.map((w) => ({
      id: w.id,
      clientName: w.clientName,
      projectName: w.projectName,
      contractType: w.contractType,
      ended: w.endedAt !== null,
      openTasks: count((g) => g.workspaceId === w.id && g.status !== "DONE"),
      members: w.members.map((m) => ({
        id: m.id,
        title: m.title,
        userId: m.user.id,
        name: m.user.name,
        email: m.user.email,
        isActive: m.user.isActive,
        hasLoggedIn: m.user.lastLoginAt !== null,
      })),
      seats: w.seats.map((s) => ({
        id: s.id,
        code: s.code,
        title: s.title,
        contractType: s.contractType,
        user: s.user,
        todo: count((g) => g.seatId === s.id && g.status === "TODO"),
        active: count((g) => g.seatId === s.id && (g.status === "IN_PROGRESS" || g.status === "IN_REVIEW")),
        done: count((g) => g.seatId === s.id && g.status === "DONE"),
        report: reportOf(s.id),
      })),
    })),
  };
}
export type ClientMapData = Awaited<ReturnType<typeof clientMap>>;
export type ClientNode = ClientMapData["clients"][number];
export type SeatNode = ClientNode["seats"][number];
export type MemberNode = ClientNode["members"][number];
export type BenchPerson = ClientMapData["bench"][number];

/** Names for the admin's sidebar, marked when the client wrote something new. */
export async function activeClients(userId: string) {
  const rows = await db.workspace.findMany({
    where: { endedAt: null },
    orderBy: { clientName: "asc" },
    take: 50,
    select: {
      id: true,
      clientName: true,
      messages: { where: { side: "CLIENT" }, orderBy: { seq: "desc" }, take: 1, select: { seq: true } },
      reads: { where: { userId }, select: { lastSeq: true } },
    },
  });
  return rows.map((w) => ({
    id: w.id,
    clientName: w.clientName,
    unread: (w.messages[0]?.seq ?? 0) > (w.reads[0]?.lastSeq ?? 0),
  }));
}

/* ── Admin: clients ───────────────────────────────────────────────────────── */

const entry = (
  ctx: ActionContext,
  action: string,
  targetId: string,
  data: { before?: unknown; after?: unknown } = {},
) => ({ action, actorId: ctx.user.id, targetType: "Workspace", targetId, meta: ctx.meta, ...data });

/** A plain login: the optional parts of the employee form stay empty. */
const login = (
  name: string,
  email: string,
  role: "CLIENT" | "EMPLOYEE",
  designation: string | null = null,
) => ({
  name,
  email,
  role,
  designation,
  phone: null,
  department: null,
  managerId: null,
  joiningDate: null,
  shiftStart: null,
  shiftEnd: null,
  employeeCode: null,
  allocations: [],
});

async function activeWorkspace(tx: Tx, id: string) {
  const w = await tx.workspace.findUnique({ where: { id } });
  if (!w) throw notFound("Client");
  if (w.endedAt) throw conflict("This client has been terminated. Reactivate it first.");
  return w;
}

/** Creates the base and the client's first login together, or neither. */
export async function createWorkspace(input: z.output<typeof createWorkspaceSchema>, ctx: ActionContext) {
  const { contactName, contactEmail, ...data } = input;
  return createUser(login(contactName, contactEmail, "CLIENT"), ctx, async (tx, userId) => {
    const w = await tx.workspace.create({
      data: { ...data, members: { create: { userId, title: "Owner" } } },
    });
    await audit(entry(ctx, "workspace.create", w.id, { after: input }), tx);
  });
}

export async function updateWorkspace(input: z.output<typeof updateWorkspaceSchema>, ctx: ActionContext) {
  const { id, ...data } = input;
  await db.$transaction(async (tx) => {
    const before = await tx.workspace.findUnique({ where: { id } });
    if (!before) throw notFound("Client");
    await tx.workspace.update({ where: { id }, data });
    await audit(entry(ctx, "workspace.update", id, { before, after: data }), tx);
  });
}

/** Terminating signs every client login out and frees the team. Work history is kept. */
export async function setWorkspaceEnded(input: { id: string; ended: boolean }, ctx: ActionContext) {
  await db.$transaction(async (tx) => {
    await lock(tx, "seats");
    const w = await tx.workspace.findUnique({ where: { id: input.id }, include: { members: true } });
    if (!w) throw notFound("Client");
    await tx.workspace.update({ where: { id: w.id }, data: { endedAt: input.ended ? new Date() : null } });
    if (input.ended) await tx.seat.updateMany({ where: { workspaceId: w.id }, data: { userId: null } });
    const users = w.members.map((m) => m.userId);
    await tx.user.updateMany({ where: { id: { in: users } }, data: { isActive: !input.ended } });
    if (input.ended) for (const id of users) await revokeAllSessions(id, tx);
    await audit(entry(ctx, input.ended ? "workspace.terminate" : "workspace.reactivate", w.id), tx);
  });
}

/** Deletes the client, its logins and all its work for good. Employees keep their accounts and become free. */
export async function deleteWorkspace(id: string, ctx: ActionContext) {
  await db.$transaction(async (tx) => {
    await lock(tx, "seats");
    const w = await tx.workspace.findUnique({
      where: { id },
      include: { members: { include: { user: true } } },
    });
    if (!w) throw notFound("Client");
    const logins = w.members.filter((m) => m.user.role === "CLIENT");
    await tx.workspace.delete({ where: { id } });
    await tx.user.deleteMany({ where: { id: { in: logins.map((m) => m.userId) } } });
    const href = `/portal/w/${id}`;
    await tx.notification.deleteMany({ where: { OR: [{ href }, { href: { startsWith: `${href}/` } }] } });
    const before = {
      clientName: w.clientName,
      projectName: w.projectName,
      logins: logins.map((m) => m.user.email),
    };
    await audit(entry(ctx, "workspace.delete", id, { before }), tx);
  });
}

/* ── Admin: the client's own people ───────────────────────────────────────── */

export async function addMember(input: z.output<typeof addMemberSchema>, ctx: ActionContext) {
  return createUser(login(input.name, input.email, "CLIENT"), ctx, async (tx, userId) => {
    await activeWorkspace(tx, input.workspaceId);
    await tx.workspaceMember.create({
      data: { workspaceId: input.workspaceId, userId, title: input.title },
    });
    await markJoined(tx, input.workspaceId, userId);
    await audit(entry(ctx, "workspace.member_add", input.workspaceId, { after: input }), tx);
  });
}

async function getMember(tx: Tx, id: string) {
  const m = await tx.workspaceMember.findUnique({ where: { id }, include: { user: true } });
  if (!m || m.user.role !== "CLIENT") throw notFound("Client login");
  return m;
}

export async function updateMember(input: z.output<typeof updateMemberSchema>, ctx: ActionContext) {
  await db.$transaction(async (tx) => {
    const m = await getMember(tx, input.id);
    const clash = await tx.user.findUnique({ where: { email: input.email } });
    if (clash && clash.id !== m.userId) throw conflict("Another user already has that email address.");
    await tx.workspaceMember.update({ where: { id: m.id }, data: { title: input.title } });
    await tx.user.update({ where: { id: m.userId }, data: { name: input.name, email: input.email } });
    if (m.user.email !== input.email) {
      await tx.passwordResetToken.deleteMany({ where: { userId: m.userId } });
      await revokeAllSessions(m.userId, tx);
    }
    const before = { name: m.user.name, email: m.user.email, title: m.title };
    await audit(entry(ctx, "workspace.member_update", m.workspaceId, { before, after: input }), tx);
  });
}

/** Deletes the login for good. Their messages stay, under the name they were sent with. */
export async function removeMember(id: string, ctx: ActionContext) {
  await db.$transaction(async (tx) => {
    const m = await getMember(tx, id);
    await tx.user.delete({ where: { id: m.userId } });
    const before = { name: m.user.name, email: m.user.email };
    await audit(entry(ctx, "workspace.member_remove", m.workspaceId, { before }), tx);
  });
}

/* ── Admin: seats (the team a client sees by code name) ───────────────────── */

async function assertCodeFree(tx: Tx, workspaceId: string, code: string, exceptId?: string) {
  const clash = await tx.seat.findUnique({ where: { workspaceId_code: { workspaceId, code } } });
  if (clash && clash.id !== exceptId)
    throw invalid(`The code name ${code} is already used for this client.`, { code: "Already used" });
}

async function assertFree(tx: Tx, userId: string) {
  const u = await tx.user.findUnique({ where: { id: userId }, include: { seat: true } });
  if (!u || !u.isActive || u.role === "CLIENT" || u.role === "ADMIN")
    throw invalid("Pick an active employee.");
  if (u.seat) throw conflict(`${u.name} already works for another client. Use Shift to move them.`);
}

/** Messages sent before someone joined do not wait for them before showing as received or read. */
async function markJoined(tx: Tx, workspaceId: string, userId: string) {
  const newest = await tx.workspaceMessage.aggregate({ where: { workspaceId }, _max: { seq: true } });
  const sinceSeq = newest._max.seq ?? 0;
  await tx.workspaceRead.upsert({
    where: { workspaceId_userId: { workspaceId, userId } },
    create: { workspaceId, userId, sinceSeq },
    update: { sinceSeq },
  });
}

async function welcome(tx: Tx, userId: string, w: { id: string; clientName: string }) {
  await markJoined(tx, w.id, userId);
  await notify(
    [userId],
    {
      kind: "workspace.assigned",
      title: `You now work with ${w.clientName}`,
      href: `/portal/w/${w.id}`,
    },
    tx,
  );
}

/** Returns login details when a new person was created. */
export async function addSeat(input: z.output<typeof addSeatSchema>, ctx: ActionContext) {
  const { person, userId, name, email, ...seat } = input;
  const attach = async (tx: Tx, assignee: string | null) => {
    await lock(tx, "seats");
    const w = await activeWorkspace(tx, seat.workspaceId);
    await assertCodeFree(tx, seat.workspaceId, seat.code);
    if (assignee) await assertFree(tx, assignee);
    await tx.seat.create({ data: { ...seat, userId: assignee } });
    if (assignee) await welcome(tx, assignee, w);
    await audit(entry(ctx, "seat.add", seat.workspaceId, { after: { ...seat, userId: assignee } }), tx);
  };
  if (person === "new" && name && email)
    return createUser(login(name, email, "EMPLOYEE", seat.title), ctx, attach);
  await db.$transaction((tx) => attach(tx, person === "existing" ? userId : null));
  return null;
}

async function getSeat(tx: Tx, id: string) {
  const s = await tx.seat.findUnique({ where: { id }, include: { workspace: true } });
  if (!s || s.endedAt) throw notFound("Seat");
  return s;
}

export async function updateSeat(input: z.output<typeof updateSeatSchema>, ctx: ActionContext) {
  const { id, ...data } = input;
  await db.$transaction(async (tx) => {
    const s = await getSeat(tx, id);
    await assertCodeFree(tx, s.workspaceId, data.code, id);
    await tx.seat.update({ where: { id }, data });
    const before = { code: s.code, title: s.title, contractType: s.contractType };
    await audit(entry(ctx, "seat.update", s.workspaceId, { before, after: data }), tx);
  });
}

/** Fills, replaces or empties a seat. The code name and its history stay with the seat. */
export async function assignSeat(input: z.output<typeof assignSeatSchema>, ctx: ActionContext) {
  await db.$transaction(async (tx) => {
    await lock(tx, "seats");
    const s = await getSeat(tx, input.id);
    if (input.userId) {
      await activeWorkspace(tx, s.workspaceId);
      await assertFree(tx, input.userId);
    }
    await tx.seat.update({ where: { id: s.id }, data: { userId: input.userId } });
    if (input.userId) await welcome(tx, input.userId, s.workspace);
    await audit(
      entry(ctx, input.userId ? "seat.assign" : "seat.vacate", s.workspaceId, {
        before: { code: s.code, userId: s.userId },
        after: { userId: input.userId },
      }),
      tx,
    );
  });
}

/** Moves the person to another client. The old seat stays, vacant, for a replacement. */
export async function moveSeat(input: z.output<typeof moveSeatSchema>, ctx: ActionContext) {
  await db.$transaction(async (tx) => {
    await lock(tx, "seats");
    const from = await getSeat(tx, input.fromSeatId);
    const { userId } = from;
    if (!userId) throw conflict("Nobody is on this seat.");
    if (from.workspaceId === input.workspaceId) throw invalid("Pick a different client.");
    const w = await activeWorkspace(tx, input.workspaceId);
    await tx.seat.update({ where: { id: from.id }, data: { userId: null } });
    if (input.toSeatId) {
      const to = await getSeat(tx, input.toSeatId);
      if (to.workspaceId !== w.id || to.userId) throw conflict("That seat is no longer vacant.");
      await tx.seat.update({ where: { id: to.id }, data: { userId } });
    } else if (input.code) {
      await assertCodeFree(tx, w.id, input.code);
      const { title, contractType } = from;
      await tx.seat.create({
        data: { workspaceId: w.id, code: input.code, title, contractType, userId },
      });
    }
    await welcome(tx, userId, w);
    const before = { workspaceId: from.workspaceId, code: from.code, userId };
    await audit(entry(ctx, "seat.move", w.id, { before, after: input }), tx);
  });
}

/** Ends the employee's account and leaves their seat vacant. */
export async function terminateSeat(id: string, ctx: ActionContext) {
  const s = await db.seat.findUnique({ where: { id } });
  if (!s?.userId) throw notFound("Employee");
  await setUserActive({ id: s.userId, isActive: false }, ctx);
  await assignSeat({ id, userId: null }, ctx);
}

/** A seat with history is archived, so old reports keep their author; an unused one is deleted. */
export async function deleteSeat(id: string, ctx: ActionContext) {
  await db.$transaction(async (tx) => {
    const s = await getSeat(tx, id);
    const used = await tx.seat.count({
      where: { id, OR: [{ tasks: { some: {} } }, { reports: { some: {} } }, { messages: { some: {} } }] },
    });
    if (used) {
      await tx.workspaceTask.updateMany({
        where: { seatId: id, status: { not: "DONE" } },
        data: { seatId: null },
      });
      await tx.seat.update({ where: { id }, data: { endedAt: new Date(), userId: null } });
    } else {
      await tx.seat.delete({ where: { id } });
    }
    const before = { code: s.code, userId: s.userId };
    await audit(entry(ctx, "seat.delete", s.workspaceId, { before }), tx);
  });
}
