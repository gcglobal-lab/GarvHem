import type { Metadata } from "next";
import { TaskColumns } from "@/components/portal/workspace/task-columns";
import { requirePageUser } from "@/lib/auth/guards";
import { flatParams, orNotFound, type SearchParams } from "@/lib/page";
import { workspaceTasks, workspaceTeam } from "@/server/workspace-work";
import { workspaceAccess } from "@/server/workspaces";

export const metadata: Metadata = { title: "Tasks" };

type Props = { params: Promise<{ id: string }>; searchParams: SearchParams };

export default async function WorkspaceTasksPage({ params, searchParams }: Props) {
  const user = await requirePageUser({ allowClient: true });
  const access = await orNotFound(workspaceAccess(user, (await params).id));
  const { seat = "" } = await flatParams(searchParams);
  const team = await workspaceTeam(access);
  const seatFilter = team.some((s) => s.id === seat) ? seat : "";
  const tasks = await workspaceTasks(access, { seatId: seatFilter || undefined });
  return (
    <TaskColumns
      workspaceId={access.id}
      tasks={tasks}
      seats={team.map(({ id, code, title, realName }) => ({ id, code, title, realName }))}
      canEdit={access.as !== "TEAM" && !access.ended}
      seatFilter={seatFilter}
    />
  );
}
