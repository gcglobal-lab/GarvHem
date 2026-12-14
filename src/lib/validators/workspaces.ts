import { z } from "zod";
import { email, id, isoDate, optionalIsoDate, optionalText, text } from "./common";
import { TASK_PRIORITIES, TASK_STATUSES } from "./tasks";

export const CONTRACT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT"] as const;
export type ContractTypeName = (typeof CONTRACT_TYPES)[number];
export const CONTRACT_LABEL: Record<ContractTypeName, string> = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CONTRACT: "Contract",
};

const contractType = z.enum(CONTRACT_TYPES);
const clientName = text(100, 2, "Enter the client name");
const projectName = text(120, 2, "Enter the project name");
const personName = text(100, 2, "Enter the full name");
const seatCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9-]{1,19}$/, "Use 2 to 20 letters, numbers and dashes");
const title = optionalText(60);
const optionalId = z
  .union([z.literal(""), id])
  .nullish()
  .transform((v) => v || null);

/** "Northwind Traders" with two codes in use: NOR-03. */
export function suggestSeatCode(client: string, taken: readonly string[]): string {
  const prefix = client
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 3)
    .padEnd(3, "X");
  const used = new Set(taken);
  let n = taken.length + 1;
  const code = () => `${prefix}-${String(n).padStart(2, "0")}`;
  while (used.has(code())) n++;
  return code();
}

/* ── Admin: clients, logins and seats ─────────────────────────────────────── */

export const createWorkspaceSchema = z.object({
  clientName,
  projectName,
  contractType,
  contactName: personName,
  contactEmail: email,
});
export const updateWorkspaceSchema = z.object({ id, clientName, projectName, contractType });
export const endWorkspaceSchema = z.object({ id, ended: z.boolean() });

export const deleteWorkspaceSchema = z.object({ id });

export const addMemberSchema = z.object({ workspaceId: id, name: personName, email, title });
export const updateMemberSchema = z.object({ id, name: personName, email, title });
export const memberIdSchema = z.object({ id });

export const PERSON_MODES = ["existing", "new", "vacant"] as const;
export const addSeatSchema = z
  .object({
    workspaceId: id,
    code: seatCode,
    title,
    contractType,
    person: z.enum(PERSON_MODES),
    userId: optionalId,
    name: optionalText(100),
    email: z
      .union([z.literal(""), email])
      .nullish()
      .transform((v) => v || null),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.person === "existing" && !v.userId) issue("userId", "Pick an employee");
    if (v.person === "new" && (v.name ?? "").length < 2) issue("name", "Enter the full name");
    if (v.person === "new" && !v.email) issue("email", "Enter a valid email address");
  });
export const updateSeatSchema = z.object({ id, code: seatCode, title, contractType });
/** An empty userId leaves the seat vacant. */
export const assignSeatSchema = z.object({ id, userId: optionalId });
export const moveSeatSchema = z
  .object({
    fromSeatId: id,
    workspaceId: id,
    /** A vacant seat at the new client, or empty for a new one. */
    toSeatId: optionalId,
    code: z
      .union([z.literal(""), seatCode])
      .nullish()
      .transform((v) => v || null),
  })
  .refine((v) => v.toSeatId || v.code, { path: ["code"], message: "Enter a code name" });
export const seatIdSchema = z.object({ id });

/* ── Inside a workspace ───────────────────────────────────────────────────── */

export const workspaceTaskSchema = z.object({
  id: id.optional(),
  workspaceId: id,
  title: text(160, 3, "Enter a title (at least 3 characters)"),
  description: text(5000).default(""),
  priority: z.enum(TASK_PRIORITIES).default("MEDIUM"),
  dueDate: optionalIsoDate,
  seatId: optionalId,
});
export const workspaceTaskStatusSchema = z.object({ id, status: z.enum(TASK_STATUSES) });
export const workspaceTaskIdSchema = z.object({ id });

export const workspaceReportSchema = z.object({
  workspaceId: id,
  workDate: isoDate,
  summary: text(5000, 10, "Describe what you did (at least 10 characters)"),
  hours: z.number("Enter the hours you worked").min(0.25, "Enter the hours you worked").max(24),
  taskIds: z.array(id).max(50).default([]),
  blockers: text(2000).default(""),
  nextPlan: text(2000).default(""),
});
export const workspaceMessageSchema = z.object({
  workspaceId: id,
  body: text(4000, 1, "Write a message"),
  /** Chosen by the browser, so a retried send is recognised. */
  clientId: z.uuid().optional(),
});
const messageSeq = z.number().int().min(0).max(2_147_483_647);
/** How far this person has received and read a conversation. */
export const workspaceReceiptSchema = z
  .object({ delivered: messageSeq.optional(), read: messageSeq.optional() })
  .refine((r) => r.delivered !== undefined || r.read !== undefined, "Nothing to record");
