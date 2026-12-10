"use client";

import { CalendarClock, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  deleteWorkspaceTaskAction,
  saveWorkspaceTaskAction,
  setWorkspaceTaskStatusAction,
} from "@/actions/workspaces";
import { PriorityBadge, TASK_PRIORITY, TASK_STATUS } from "@/components/portal/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useAction } from "@/components/ui/use-action";
import { formatISODate } from "@/lib/time";
import { cn } from "@/lib/utils";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriorityName,
  type TaskStatusName,
} from "@/lib/validators/tasks";
import type { TeamSeat, WorkspaceTaskRow } from "@/server/workspace-work";

type Seat = Pick<TeamSeat, "id" | "code" | "title" | "realName">;

const DOT: Record<TaskStatusName, string> = {
  TODO: "bg-muted",
  IN_PROGRESS: "bg-accent",
  IN_REVIEW: "bg-warning",
  DONE: "bg-success",
};

function StatusSelect({ task }: { task: WorkspaceTaskRow }) {
  const { run, pending } = useAction(setWorkspaceTaskStatusAction, { success: "Status updated." });
  return (
    <Select
      aria-label={`Status of ${task.title}`}
      value={task.status}
      disabled={pending}
      onChange={(e) => void run({ id: task.id, status: e.target.value as TaskStatusName })}
    >
      {TASK_STATUSES.map((s) => (
        <option key={s} value={s}>
          {TASK_STATUS[s].label}
        </option>
      ))}
    </Select>
  );
}

function TaskDialog({
  workspaceId,
  task,
  seats,
  canEdit,
  onClose,
}: {
  workspaceId: string;
  task: WorkspaceTaskRow | null;
  seats: Seat[];
  canEdit: boolean;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [seatId, setSeatId] = useState(task?.seat?.id ?? "");
  const [priority, setPriority] = useState<TaskPriorityName>(task?.priority ?? "MEDIUM");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const save = useAction(saveWorkspaceTaskAction, {
    success: task ? "Task saved." : "Task added.",
    onSuccess: onClose,
  });
  const remove = useAction(deleteWorkspaceTaskAction, { success: "Task deleted.", onSuccess: onClose });

  if (!canEdit)
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()} title={task?.title}>
        <p className="text-sm leading-relaxed break-words whitespace-pre-line">
          {task?.description || "No description."}
        </p>
      </Dialog>
    );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={task ? "Edit task" : "New task"}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save.run({ id: task?.id, workspaceId, title, description, seatId, priority, dueDate });
        }}
      >
        <Field label="Task" required error={save.fieldErrors.title}>
          <Input required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Details" error={save.fieldErrors.description}>
          <Textarea maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Assigned to" error={save.fieldErrors.seatId}>
          <Select value={seatId} onChange={(e) => setSeatId(e.target.value)}>
            <option value="">Nobody yet</option>
            {seats.map((s) => (
              <option key={s.id} value={s.id}>
                {[s.code, s.title, s.realName].filter(Boolean).join(", ")}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority">
            <Select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriorityName)}>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {TASK_PRIORITY[p].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due date" error={save.fieldErrors.dueDate}>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
        </div>
        <DialogFooter className="sm:justify-between">
          {task ? (
            <ConfirmDialog
              trigger={
                <Button variant="ghost" className="text-danger">
                  <Trash2 aria-hidden /> Delete
                </Button>
              }
              title="Delete this task?"
              description="It is removed for everyone on the project."
              confirmLabel="Delete task"
              onConfirm={() => remove.run({ id: task.id })}
            />
          ) : (
            <span />
          )}
          <Button type="submit" variant="brand" loading={save.pending}>
            {task ? "Save task" : "Add task"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function TaskCard({ task, onOpen }: { task: WorkspaceTaskRow; onOpen: () => void }) {
  return (
    <li className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        {task.seat ? (
          <Badge tone="outline">{task.seat.code}</Badge>
        ) : (
          <Badge tone="warning">Unassigned</Badge>
        )}
        <PriorityBadge priority={task.priority} />
      </div>
      <button
        onClick={onOpen}
        className={cn(
          "mt-2.5 block w-full text-left text-[15px] leading-snug font-medium break-words hover:underline",
          task.status === "DONE" && "text-muted",
        )}
      >
        {task.title}
      </button>
      {task.dueDate ? (
        <p
          className={cn(
            "mt-2 flex items-center gap-1.5 text-xs",
            task.overdue ? "font-medium text-danger" : "text-muted",
          )}
        >
          <CalendarClock className="size-3.5" aria-hidden />
          {task.overdue ? "Overdue, " : "Due "}
          {formatISODate(task.dueDate, "d MMM")}
        </p>
      ) : null}
      {task.canMove ? (
        <div className="mt-3">
          <StatusSelect task={task} />
        </div>
      ) : null}
    </li>
  );
}

export function TaskColumns({
  workspaceId,
  tasks,
  seats,
  canEdit,
  seatFilter,
}: {
  workspaceId: string;
  tasks: WorkspaceTaskRow[];
  seats: Seat[];
  canEdit: boolean;
  seatFilter: string;
}) {
  const [open, setOpen] = useState<WorkspaceTaskRow | "new" | null>(null);
  const base = `/portal/w/${workspaceId}/tasks`;
  const chip = (href: string, label: string, active: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-surface text-muted hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by person" className="flex flex-wrap gap-2">
          {chip(base, "Everyone", !seatFilter)}
          {seats.map((s) => chip(`${base}?seat=${s.id}`, s.code, seatFilter === s.id))}
        </nav>
        {canEdit ? (
          <Button variant="brand" onClick={() => setOpen("new")}>
            <Plus aria-hidden /> New task
          </Button>
        ) : null}
      </div>
      <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TASK_STATUSES.map((status) => {
          const items = tasks.filter((t) => t.status === status);
          return (
            <section
              key={status}
              aria-label={TASK_STATUS[status].label}
              className="rounded-3xl bg-surface-2 p-3"
            >
              <h2 className="flex items-center gap-2 px-2 pt-1 pb-3 text-sm font-semibold tracking-normal">
                <span className={cn("size-2 rounded-full", DOT[status])} aria-hidden />
                {TASK_STATUS[status].label}
                <span className="tabular ml-auto text-xs font-medium text-muted">{items.length}</span>
              </h2>
              {items.length ? (
                <ul className="space-y-3">
                  {items.map((t) => (
                    <TaskCard key={t.id} task={t} onOpen={() => setOpen(t)} />
                  ))}
                </ul>
              ) : (
                <p className="px-2 pb-3 text-[13px] text-muted">Nothing here.</p>
              )}
            </section>
          );
        })}
      </div>
      {open ? (
        <TaskDialog
          workspaceId={workspaceId}
          task={open === "new" ? null : open}
          seats={seats}
          canEdit={canEdit}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  );
}
