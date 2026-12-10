import type { Metadata } from "next";
import Link from "next/link";
import { ReportList } from "@/components/portal/workspace/report-list";
import { WorkReportForm } from "@/components/portal/workspace/work-report";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LinkTabs } from "@/components/ui/tabs";
import { requirePageUser } from "@/lib/auth/guards";
import { flatParams, orNotFound, type SearchParams } from "@/lib/page";
import { page as pageSchema } from "@/lib/validators/common";
import { reportDates, workspaceReports, workspaceTasks, workspaceTeam } from "@/server/workspace-work";
import { workspaceAccess } from "@/server/workspaces";

export const metadata: Metadata = { title: "Daily reports" };

type Props = { params: Promise<{ id: string }>; searchParams: SearchParams };

export default async function WorkspaceReportsPage({ params, searchParams }: Props) {
  const user = await requirePageUser({ allowClient: true });
  const access = await orNotFound(workspaceAccess(user, (await params).id));
  const q = await flatParams(searchParams);
  const page = pageSchema.parse(q.page);
  const base = `/portal/w/${access.id}/reports`;
  const [team, dates, tasks, recent] = await Promise.all([
    workspaceTeam(access),
    reportDates(),
    access.seat ? workspaceTasks(access, { seatId: access.seat.id }) : [],
    access.seat ? workspaceReports(access, { take: 2 }) : null,
  ]);
  const seatId = team.some((s) => s.id === q.seat) ? q.seat : undefined;
  const { rows, pages } = await workspaceReports(access, { seatId, page });
  const at = (n: number) =>
    `${base}?${new URLSearchParams({ ...(seatId ? { seat: seatId } : {}), page: String(n) })}`;

  return (
    <div className="space-y-5">
      {access.seat ? (
        <Card>
          <CardHeader title="Daily work report" description="Goes straight to the client when you send it." />
          <CardBody>
            <WorkReportForm
              workspaceId={access.id}
              dates={dates}
              tasks={tasks.map(({ id, title }) => ({ id, title }))}
              sent={(recent?.rows ?? []).map(
                ({ workDate, summary, hours, blockers, nextPlan, tasks: t }) => ({
                  workDate,
                  summary,
                  hours,
                  blockers,
                  nextPlan,
                  taskIds: t.map((x) => x.id),
                }),
              )}
            />
          </CardBody>
        </Card>
      ) : team.length ? (
        <LinkTabs
          label="Filter by person"
          items={[
            { href: base, label: "Everyone", active: !seatId },
            ...team.map((s) => ({ href: `${base}?seat=${s.id}`, label: s.code, active: seatId === s.id })),
          ]}
        />
      ) : null}

      <Card>
        <CardHeader title={access.seat ? "Sent reports" : "Daily reports"} />
        <div className="mt-2">
          <ReportList rows={rows} empty="They appear here at the end of each working day." />
        </div>
        {pages > 1 ? (
          <nav
            aria-label="Pages"
            className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-sm text-muted"
          >
            <span>
              Page {page} of {pages}
            </span>
            <span className="flex gap-2">
              {page > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={at(page - 1)}>Newer</Link>
                </Button>
              ) : null}
              {page < pages ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={at(page + 1)}>Older</Link>
                </Button>
              ) : null}
            </span>
          </nav>
        ) : null}
      </Card>
    </div>
  );
}
