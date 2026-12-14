"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "@/lib/action";
import {
  addMemberSchema,
  addSeatSchema,
  assignSeatSchema,
  createWorkspaceSchema,
  deleteWorkspaceSchema,
  endWorkspaceSchema,
  memberIdSchema,
  moveSeatSchema,
  seatIdSchema,
  updateMemberSchema,
  updateSeatSchema,
  updateWorkspaceSchema,
  workspaceMessageSchema,
  workspaceReportSchema,
  workspaceTaskIdSchema,
  workspaceTaskSchema,
  workspaceTaskStatusSchema,
} from "@/lib/validators/workspaces";
import {
  deleteWorkspaceTask,
  saveWorkspaceReport,
  saveWorkspaceTask,
  sendWorkspaceMessage,
  setWorkspaceTaskStatus,
} from "@/server/workspace-work";
import {
  addMember,
  addSeat,
  assignSeat,
  createWorkspace,
  deleteSeat,
  deleteWorkspace,
  moveSeat,
  removeMember,
  setWorkspaceEnded,
  terminateSeat,
  updateMember,
  updateSeat,
  updateWorkspace,
} from "@/server/workspaces";

const refresh = () => revalidatePath("/portal", "layout");

/* ── Admin ────────────────────────────────────────────────────────────────── */

export const createWorkspaceAction = createAction(
  { name: "workspace.create", permission: "workspaces.manage", schema: createWorkspaceSchema },
  async (input, ctx) => {
    const login = await createWorkspace(input, ctx);
    refresh();
    return login;
  },
);
export const updateWorkspaceAction = createAction(
  { name: "workspace.update", permission: "workspaces.manage", schema: updateWorkspaceSchema },
  async (input, ctx) => {
    await updateWorkspace(input, ctx);
    refresh();
  },
);
export const endWorkspaceAction = createAction(
  { name: "workspace.end", permission: "workspaces.manage", schema: endWorkspaceSchema },
  async (input, ctx) => {
    await setWorkspaceEnded(input, ctx);
    refresh();
  },
);
export const deleteWorkspaceAction = createAction(
  { name: "workspace.delete", permission: "workspaces.manage", schema: deleteWorkspaceSchema },
  async (input, ctx) => {
    await deleteWorkspace(input.id, ctx);
    refresh();
  },
);
export const addMemberAction = createAction(
  { name: "workspace.member_add", permission: "workspaces.manage", schema: addMemberSchema },
  async (input, ctx) => {
    const login = await addMember(input, ctx);
    refresh();
    return login;
  },
);
export const updateMemberAction = createAction(
  { name: "workspace.member_update", permission: "workspaces.manage", schema: updateMemberSchema },
  async (input, ctx) => {
    await updateMember(input, ctx);
    refresh();
  },
);
export const removeMemberAction = createAction(
  { name: "workspace.member_remove", permission: "workspaces.manage", schema: memberIdSchema },
  async (input, ctx) => {
    await removeMember(input.id, ctx);
    refresh();
  },
);
export const addSeatAction = createAction(
  { name: "seat.add", permission: "workspaces.manage", schema: addSeatSchema },
  async (input, ctx) => {
    const login = await addSeat(input, ctx);
    refresh();
    return login;
  },
);
export const updateSeatAction = createAction(
  { name: "seat.update", permission: "workspaces.manage", schema: updateSeatSchema },
  async (input, ctx) => {
    await updateSeat(input, ctx);
    refresh();
  },
);
export const assignSeatAction = createAction(
  { name: "seat.assign", permission: "workspaces.manage", schema: assignSeatSchema },
  async (input, ctx) => {
    await assignSeat(input, ctx);
    refresh();
  },
);
export const moveSeatAction = createAction(
  { name: "seat.move", permission: "workspaces.manage", schema: moveSeatSchema },
  async (input, ctx) => {
    await moveSeat(input, ctx);
    refresh();
  },
);
export const terminateSeatAction = createAction(
  { name: "seat.terminate", permission: "workspaces.manage", schema: seatIdSchema },
  async (input, ctx) => {
    await terminateSeat(input.id, ctx);
    refresh();
  },
);
export const deleteSeatAction = createAction(
  { name: "seat.delete", permission: "workspaces.manage", schema: seatIdSchema },
  async (input, ctx) => {
    await deleteSeat(input.id, ctx);
    refresh();
  },
);

/* ── Inside a workspace: the service checks that the caller belongs there ─── */

const member = { allowClient: true, limit: { max: 120, seconds: 60 } };

export const saveWorkspaceTaskAction = createAction(
  { ...member, name: "workspace.task", schema: workspaceTaskSchema },
  async (input, ctx) => {
    await saveWorkspaceTask(input, ctx);
    refresh();
  },
);
export const setWorkspaceTaskStatusAction = createAction(
  { ...member, name: "workspace.task_status", schema: workspaceTaskStatusSchema },
  async (input, ctx) => {
    await setWorkspaceTaskStatus(input, ctx);
    refresh();
  },
);
export const deleteWorkspaceTaskAction = createAction(
  { ...member, name: "workspace.task_delete", schema: workspaceTaskIdSchema },
  async (input, ctx) => {
    await deleteWorkspaceTask(input.id, ctx);
    refresh();
  },
);
export const saveWorkspaceReportAction = createAction(
  { ...member, name: "workspace.report", schema: workspaceReportSchema },
  async (input, ctx) => {
    const result = await saveWorkspaceReport(input, ctx);
    refresh();
    return result;
  },
);
export const sendWorkspaceMessageAction = createAction(
  {
    name: "workspace.message",
    schema: workspaceMessageSchema,
    allowClient: true,
    limit: { max: 40, seconds: 60 },
  },
  (input, ctx) => sendWorkspaceMessage(input, ctx),
);
