import { CheckCircle2, CircleDashed, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/misc";
import { formatISODate } from "@/lib/time";
import type { WorkspaceReportRow } from "@/server/workspace-work";

export function ReportList({ rows, empty }: { rows: WorkspaceReportRow[]; empty: string }) {
  if (!rows.length) return <EmptyState icon={FileText} title="No reports yet" description={empty} />;
  return (
    <ul className="divide-y divide-border">
      {rows.map((r) => (
        <li key={r.id} className="px-5 py-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-[15px] font-semibold tracking-tight">{r.code}</span>
            <span className="text-[13px] text-muted">
              {[r.realName, r.title, formatISODate(r.workDate, "EEE d MMM yyyy")].filter(Boolean).join(", ")}
            </span>
            {r.hours === null ? null : (
              <Badge tone="success" className="tabular ml-auto">
                {r.hours} h
              </Badge>
            )}
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed break-words whitespace-pre-line">
            {r.summary}
          </p>
          {r.tasks.length ? (
            <ul className="mt-3 space-y-1.5 text-[13px]">
              {r.tasks.map((t) => (
                <li key={t.id} className="flex items-start gap-2">
                  {t.status === "DONE" ? (
                    <CheckCircle2 className="mt-px size-4 shrink-0 text-success" aria-label="Done" />
                  ) : (
                    <CircleDashed className="mt-px size-4 shrink-0 text-muted" aria-label="Not finished" />
                  )}
                  {t.title}
                </li>
              ))}
            </ul>
          ) : null}
          {r.blockers ? (
            <p className="mt-3 rounded-xl bg-warning-soft px-3.5 py-2.5 text-[13px] whitespace-pre-line text-warning">
              <span className="font-semibold">Blocked: </span>
              {r.blockers}
            </p>
          ) : null}
          {r.nextPlan ? (
            <p className="mt-3 text-[13px] whitespace-pre-line text-muted">
              <span className="font-semibold text-foreground">Next: </span>
              {r.nextPlan}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
