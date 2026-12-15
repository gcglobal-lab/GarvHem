import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WorkspacePreview } from "../ClientWorkspace";
import { DailyReportMock } from "../DailyReportMock";
import { SplitHeading } from "../layout-parts";
import { PROCESS } from "../process-steps";

const TABS = [
  { value: "start", label: "How you start" },
  { value: "daily", label: "Daily report" },
  { value: "workspace", label: "Workspace" },
] as const;

const DAILY = [
  "Finished tasks, hours and blockers in writing",
  "The plan for the next working day",
  "One GARVHEM manager who answers for it",
  "Named logins and the least access needed",
];

const WORKSPACE = [
  "Give work to a person and set a date",
  "See what is open, in review or done",
  "One conversation with your whole team",
  "Logins for your own managers too",
];

/**
 * How we work on one screen: the process, the daily report and the client workspace share a section as tabs.
 * The full versions live on /how-it-works. Every panel is in the HTML, so search engines read all three.
 */
export function InsideGarvhem() {
  return (
    <Tabs defaultValue="start">
      <SplitHeading title="From your brief to daily reports" className="mb-9">
        How you start, what you see each day and where you see it.
      </SplitHeading>
      <TabsList
        aria-label="How working with GARVHEM looks"
        className="w-full rounded-2xl border border-border p-1.5 sm:w-fit"
      >
        {TABS.map((t) => (
          <TabsTrigger
            key={t.value}
            value={t.value}
            className="h-11 flex-1 justify-center rounded-xl px-2 text-sm data-[state=active]:bg-brand data-[state=active]:text-white sm:px-6 sm:text-[15px]"
          >
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>

      <Panel value="start">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
          {PROCESS.map((s, i) => (
            <li
              key={s.title}
              className="flex gap-4 rounded-2xl border border-border bg-surface p-5 sm:last:col-span-2 lg:flex-col lg:gap-8 lg:p-6 lg:last:col-span-1"
            >
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full border border-signal font-display text-sm font-semibold"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="font-display text-lg leading-snug font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted">You spend about an hour in total before day one. We do the rest.</p>
          <More href="/how-it-works">See each step in detail</More>
        </div>
      </Panel>

      <Panel value="daily">
        <Split
          title="You always know what your team did today"
          text="Offshore work fails when it is invisible. Ours is written down, every day, by the person who did it."
          points={DAILY}
          more={<More href="/how-it-works#daily-reports">More on daily reports</More>}
        >
          <DailyReportMock compact />
        </Split>
      </Panel>

      <Panel value="workspace">
        <Split
          title="Log in and see your whole team at work"
          text="Every client gets a private workspace, built in-house. Your project, your people and your reports, and nobody else's."
          points={WORKSPACE}
          more={<More href="/how-it-works#workspace">Look inside the workspace</More>}
        >
          <WorkspacePreview />
        </Split>
      </Panel>
    </Tabs>
  );
}

/** Panels keep one height on large screens, so changing tabs does not move the page. */
function Panel({ value, children }: { value: string; children: ReactNode }) {
  return (
    <TabsContent
      value={value}
      forceMount
      className="mt-8 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring data-[state=inactive]:hidden lg:flex lg:min-h-[31rem] lg:flex-col lg:justify-center"
    >
      {children}
    </TabsContent>
  );
}

function Split({
  title,
  text,
  points,
  more,
  children,
}: {
  title: string;
  text: string;
  points: string[];
  more: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-5">
        <h3 className="font-display text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
          {title}
        </h3>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">{text}</p>
        <ul className="mt-6 space-y-3">
          {points.map((p) => (
            <li key={p} className="flex gap-3">
              <Check className="mt-0.5 size-5 shrink-0 text-brand-strong" strokeWidth={2.5} aria-hidden />
              {p}
            </li>
          ))}
        </ul>
        <div className="mt-8">{more}</div>
      </div>
      <div className="lg:col-span-7">{children}</div>
    </div>
  );
}

function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild variant="primary" size="lg">
      <Link href={href}>
        {children}
        <ArrowRight aria-hidden />
      </Link>
    </Button>
  );
}
