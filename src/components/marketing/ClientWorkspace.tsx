import { ArrowRight, ClipboardList, FileText, MessagesSquare, UserPlus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { H2, Lead } from "./layout-parts";

const FEATURES = [
  {
    icon: ClipboardList,
    title: "Tasks",
    text: "Give work to a person, set a date and see what is open, in review or done.",
  },
  {
    icon: FileText,
    title: "Daily work reports",
    text: "Each person reports hours, finished work and blockers before they leave.",
  },
  {
    icon: MessagesSquare,
    title: "Messages",
    text: "One conversation with your whole team and GARVHEM support.",
  },
  {
    icon: UserPlus,
    title: "Your managers too",
    text: "Ask us for a login for anyone on your side who runs the work.",
  },
];

const TEAM = [
  { code: "ACM-01", role: "Web developer", task: "Checkout page, mobile layout", sent: true },
  { code: "ACM-02", role: "Accountant", task: "November reconciliation", sent: true },
  { code: "ACM-03", role: "IT support", task: "New laptop setup for sales", sent: false },
];
const COUNTS = [
  ["To do", 4],
  ["In progress", 3],
  ["In review", 2],
  ["Done in 7 days", 11],
] as const;

/** The workspace every client gets, with a drawing of it. Clearly labelled as sample data. */
export function ClientWorkspace() {
  return (
    <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-5">
        <div data-reveal>
          <H2>Log in and see your whole team at work</H2>
          <Lead className="mt-5">
            Every client gets a private workspace, built in-house. Your project, your people and your reports,
            and nobody else&apos;s.
          </Lead>
        </div>
        <ul className="mt-9 space-y-6">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-brand-strong" aria-hidden />
              <span>
                <span className="block font-display font-semibold tracking-tight">{title}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <Button asChild variant="primary" size="lg" className="mt-10">
          <Link href="/guides/client-workspace">
            How the workspace works
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>

      <div className="lg:col-span-7" data-reveal="1">
        <WorkspacePreview />
      </div>
    </div>
  );
}

/** The drawing on its own, also used in the tabs on the home page. */
export function WorkspacePreview() {
  return (
    <figure className="overflow-hidden rounded-3xl border border-border bg-surface shadow-lift">
      <div className="relative overflow-hidden border-b border-border bg-ink-800 px-6 py-7 text-white sm:px-8">
        <span
          aria-hidden
          className="absolute inset-y-0 right-14 hidden w-16 -skew-x-[24deg] bg-brand sm:block"
        />
        <span
          aria-hidden
          className="absolute inset-y-0 right-6 hidden w-4 -skew-x-[24deg] bg-white/15 sm:block"
        />
        <p className="font-display text-2xl font-semibold tracking-tight">Online store rebuild</p>
        <p className="mt-1 text-sm text-white/70">Acme Trading, full time</p>
      </div>
      <dl className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
        {COUNTS.map(([label, n]) => (
          <div key={label} className="flex flex-col-reverse justify-end bg-surface px-5 py-4">
            <dt className="text-[13px] text-muted">{label}</dt>
            <dd className="tabular font-display text-2xl font-semibold">{n}</dd>
          </div>
        ))}
      </dl>
      <ul className="divide-y divide-border">
        {TEAM.map((t) => (
          <li key={t.code} className="flex items-center gap-4 px-6 py-4 sm:px-8">
            <span className="min-w-0 flex-1">
              <span className="font-display text-[15px] font-semibold tracking-tight">{t.code}</span>
              <span className="ml-2 text-[13px] text-muted">{t.role}</span>
              <span className="mt-0.5 block truncate text-[13px] text-muted">Working on: {t.task}</span>
            </span>
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                t.sent ? "bg-success-soft text-success" : "bg-surface-2 text-muted",
              )}
            >
              {t.sent ? "Report sent" : "No report yet"}
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="border-t border-border px-6 py-3 text-xs text-muted sm:px-8">
        Illustration with sample data.
      </figcaption>
    </figure>
  );
}
