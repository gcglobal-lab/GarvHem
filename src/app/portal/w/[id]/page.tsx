import type { Metadata } from "next";
import { CheckCircle2, CircleDashed, Clock3, FileText, SendHorizontal, SquareCheckBig } from "lucide-react";
import Link from "next/link";
import { Stat } from "@/components/portal/page-header";
import { ReportList } from "@/components/portal/workspace/report-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/guards";
import { orNotFound } from "@/lib/page";
import { timeAgo } from "@/lib/time";
import { CONTRACT_LABEL } from "@/lib/validators/workspaces";
import { workspaceMessages, workspaceReports, workspaceStats, workspaceTeam } from "@/server/workspace-work";
import { workspaceAccess } from "@/server/workspaces";

export const metadata: Metadata = { title: "Project" };

export default async function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser({ allowClient: true });
  const access = await orNotFound(workspaceAccess(user, (await params).id));
  const base = `/portal/w/${access.id}`;
  const [stats, team, messages, reports] = await Promise.all([
    workspaceStats(access),
    workspaceTeam(access),
    workspaceMessages(access, user, { take: 4 }),
    workspaceReports(access, { take: 3 }),
  ]);
  const mine = access.as === "TEAM";
  const me = team.find((s) => s.isMe);
  const filled = team.filter((s) => !s.vacant);
  const tasksHref = mine ? `${base}/tasks?seat=${access.seat?.id}` : `${base}/tasks`;

  return (
    <div className="space-y-5">
      {mine && me ? (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="font-display text-[15px] font-semibold tracking-tight">
              {me.reportedToday ? "Today's report is with the client" : "Finishing for the day?"}
            </p>
            <p className="mt-0.5 text-sm text-muted">
              {me.reportedToday
                ? "You can still update it until tomorrow."
                : "Send your daily work report before you leave. It goes straight to the client."}
            </p>
          </div>
          <Button asChild variant={me.reportedToday ? "outline" : "brand"}>
            <Link href={`${base}/reports`}>
              <FileText aria-hidden /> {me.reportedToday ? "View report" : "Daily work report"}
            </Link>
          </Button>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="To do" value={stats.todo} icon={CircleDashed} href={tasksHref} />
        <Stat label="In progress" value={stats.inProgress} icon={Clock3} tone="accent" href={tasksHref} />
        <Stat
          label="In review"
          value={stats.inReview}
          icon={SquareCheckBig}
          tone="warning"
          href={tasksHref}
        />
        <Stat
          label="Done in 7 days"
          value={stats.doneThisWeek}
          icon={CheckCircle2}
          tone="success"
          href={tasksHref}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Team"
            description={`${filled.filter((s) => s.reportedToday).length} of ${filled.length} sent today's report`}
          />
          {team.length ? (
            <ul className="mt-2 divide-y divide-border">
              {team.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`${base}/tasks?seat=${s.id}`}
                    className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2/60"
                  >
                    <Avatar name={s.code} className="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2">
                        <span className="font-display text-[15px] font-semibold tracking-tight">
                          {s.code}
                        </span>
                        {s.isMe ? <Badge tone="accent">You</Badge> : null}
                        {s.realName ? <span className="text-sm text-muted">{s.realName}</span> : null}
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-muted">
                        {s.workingOn
                          ? `Working on: ${s.workingOn}`
                          : [s.title, CONTRACT_LABEL[s.contractType]].filter(Boolean).join(", ")}
                      </span>
                    </span>
                    <span className="shrink-0 space-y-1 text-right">
                      <span className="tabular block text-xs text-muted">{s.openTasks} open</span>
                      {s.vacant ? (
                        <Badge tone="warning">Being assigned</Badge>
                      ) : (
                        <Badge tone={s.reportedToday ? "success" : "neutral"}>
                          {s.reportedToday ? "Report sent" : "No report yet"}
                        </Badge>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted">GARVHEM is putting your team together.</p>
          )}
        </Card>

        <Card className="flex flex-col lg:col-span-2">
          <CardHeader
            title="Messages"
            action={
              <Button asChild variant="outline" size="sm">
                <Link href={`${base}/messages`}>
                  <SendHorizontal aria-hidden /> Open
                </Link>
              </Button>
            }
          />
          {messages.length ? (
            <ul className="space-y-4 p-5">
              {messages.map((m) => (
                <li key={m.seq} className="flex gap-3">
                  <Avatar name={m.who} />
                  <p className="min-w-0 text-sm">
                    <span className="font-semibold">{m.mine ? "You" : m.who}</span>{" "}
                    <span className="text-xs text-muted">{timeAgo(m.createdAt)}</span>
                    <span className="mt-0.5 line-clamp-2 block break-words text-muted">{m.body}</span>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={SendHorizontal} title="Say hello" description="Nobody has written yet." />
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title={mine ? "Your latest reports" : "Latest daily reports"}
          action={
            <Button asChild variant="outline" size="sm">
              <Link href={`${base}/reports`}>All reports</Link>
            </Button>
          }
        />
        <div className="mt-2">
          <ReportList
            rows={reports.rows}
            empty={
              mine
                ? "Your first one goes to the client today."
                : "They appear here at the end of each working day."
            }
          />
        </div>
      </Card>
    </div>
  );
}
