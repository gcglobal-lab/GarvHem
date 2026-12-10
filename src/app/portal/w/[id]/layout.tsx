import { EyeOff } from "lucide-react";
import { WorkspaceTabs } from "@/components/portal/workspace/workspace-tabs";
import { Badge } from "@/components/ui/badge";
import { requirePageUser } from "@/lib/auth/guards";
import { orNotFound } from "@/lib/page";
import { CONTRACT_LABEL } from "@/lib/validators/workspaces";
import { workspaceAccess } from "@/server/workspaces";

type Props = { children: React.ReactNode; params: Promise<{ id: string }> };

export default async function WorkspaceLayout({ children, params }: Props) {
  const user = await requirePageUser({ allowClient: true });
  const w = await orNotFound(workspaceAccess(user, (await params).id));
  return (
    <>
      <header className="dark relative mb-6 overflow-hidden rounded-3xl bg-ink-900 px-6 py-7 text-white shadow-lift sm:px-9 sm:py-9">
        <span
          aria-hidden
          className="absolute inset-y-0 right-16 hidden w-24 -skew-x-[24deg] bg-brand sm:block"
        />
        <span
          aria-hidden
          className="absolute inset-y-0 right-4 hidden w-6 -skew-x-[24deg] bg-white/15 sm:block"
        />
        <div className="relative max-w-full sm:max-w-[75%]">
          <h1 className="text-2xl font-semibold break-words sm:text-4xl">{w.projectName}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] text-white/75">
            <span>{w.clientName}</span>
            <Badge tone="outline" className="border-white/25 text-white">
              {CONTRACT_LABEL[w.contractType]}
            </Badge>
            {w.seat ? (
              <span>
                You work here as <strong className="font-semibold text-white">{w.seat.code}</strong>
              </span>
            ) : null}
            {w.ended ? <Badge tone="danger">Terminated</Badge> : null}
          </p>
          {w.as === "ADMIN" ? (
            <p className="mt-4 flex items-center gap-2 text-[13px] text-white/65">
              <EyeOff className="size-4 shrink-0" aria-hidden />
              Nobody in this base can see that you are here. Messages you send appear as GARVHEM.
            </p>
          ) : null}
        </div>
      </header>
      <WorkspaceTabs id={w.id} />
      {children}
    </>
  );
}
