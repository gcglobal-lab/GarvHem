"use client";

import { useState } from "react";
import { saveWorkspaceReportAction } from "@/actions/workspaces";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, Input, Select, Textarea } from "@/components/ui/form";
import { useAction } from "@/components/ui/use-action";
import { formatISODate } from "@/lib/time";

type SentReport = {
  workDate: string;
  summary: string;
  hours: number | null;
  blockers: string;
  nextPlan: string;
  taskIds: string[];
};
type Props = {
  workspaceId: string;
  dates: string[];
  tasks: { id: string; title: string }[];
  sent: SentReport[];
};

/** Filled in at the end of the day; it goes straight to the client. */
export function WorkReportForm(props: Props) {
  const [date, setDate] = useState(props.dates[0] ?? "");
  const sent = props.sent.find((r) => r.workDate === date);
  return (
    <div className="space-y-5">
      <Field label="Work date">
        <Select value={date} onChange={(e) => setDate(e.target.value)}>
          {props.dates.map((d, i) => (
            <option key={d} value={d}>
              {i === 0 ? "Today" : "Yesterday"}, {formatISODate(d)}
            </option>
          ))}
        </Select>
      </Field>
      <Fields key={date} {...props} date={date} report={sent} />
    </div>
  );
}

function Fields({
  workspaceId,
  tasks,
  date,
  report,
}: Props & { date: string; report: SentReport | undefined }) {
  const [summary, setSummary] = useState(report?.summary ?? "");
  const [hours, setHours] = useState(report?.hours ? String(report.hours) : "");
  const [blockers, setBlockers] = useState(report?.blockers ?? "");
  const [nextPlan, setNextPlan] = useState(report?.nextPlan ?? "");
  const [taskIds, setTaskIds] = useState<string[]>(report?.taskIds ?? []);
  const { run, pending, fieldErrors } = useAction(saveWorkspaceReportAction, {
    success: (r) => (r.updated ? "Report updated." : "Report sent to the client."),
  });
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run({ workspaceId, workDate: date, summary, hours: Number(hours), blockers, nextPlan, taskIds });
      }}
    >
      <Field label="What did you get done?" required error={fieldErrors.summary}>
        <Textarea
          required
          className="min-h-32"
          maxLength={5000}
          placeholder="One line for each thing you finished."
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </Field>
      {tasks.length ? (
        <fieldset>
          <legend className="text-[13px] font-medium">Tasks you worked on</legend>
          <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
            {tasks.map((t) => (
              <CheckboxField
                key={t.id}
                label={t.title}
                checked={taskIds.includes(t.id)}
                onCheckedChange={(on) =>
                  setTaskIds((ids) => (on === true ? [...ids, t.id] : ids.filter((id) => id !== t.id)))
                }
              />
            ))}
          </div>
        </fieldset>
      ) : null}
      <Field label="Hours worked" required error={fieldErrors.hours} className="max-w-40">
        <Input
          required
          type="number"
          min={0.25}
          max={24}
          step={0.25}
          inputMode="decimal"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
        />
      </Field>
      <div className="grid gap-5 lg:grid-cols-2">
        <Field label="Blockers" hint="Anything you need from the client." error={fieldErrors.blockers}>
          <Textarea maxLength={2000} value={blockers} onChange={(e) => setBlockers(e.target.value)} />
        </Field>
        <Field label="Plan for tomorrow" error={fieldErrors.nextPlan}>
          <Textarea maxLength={2000} value={nextPlan} onChange={(e) => setNextPlan(e.target.value)} />
        </Field>
      </div>
      <Button type="submit" variant="brand" size="lg" loading={pending}>
        {report ? "Update report" : "Send to client"}
      </Button>
    </form>
  );
}
