import { ClipboardCheck, FileSearch, MessagesSquare, ShieldCheck, UserCheck, Video } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    icon: FileSearch,
    title: "Brief-matched screening",
    text: "We read every CV against your written brief: skills, tools, years, hours and salary.",
  },
  {
    icon: ClipboardCheck,
    title: "Practical skills test",
    text: "A task like the real work, such as a reconciliation, a pull request or a drawing, marked by a specialist.",
  },
  {
    icon: MessagesSquare,
    title: "English check",
    text: "Spoken and written, because clear updates matter as much as good work.",
  },
  {
    icon: Video,
    title: "Structured interview",
    text: "The same questions for every candidate, with written notes you receive alongside the profile.",
  },
  {
    icon: ShieldCheck,
    title: "Identity and references",
    text: "ID documents, education and previous employers checked before an offer.",
  },
  {
    icon: UserCheck,
    title: "Your interview, your decision",
    text: "You meet the shortlist and choose. Nobody starts on your work without your yes.",
  },
];

/** How candidates are filtered. Described step by step rather than with a pass-rate we cannot evidence. */
export function VettingSteps({ className }: { className?: string }) {
  return (
    <ol
      className={cn(
        "grid gap-px overflow-hidden rounded-3xl bg-border sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {STEPS.map(({ icon: Icon, title, text }, i) => (
        <li key={title} className="bg-surface p-7 sm:p-8" data-reveal={String(i % 3)}>
          <span className="flex items-center justify-between">
            <Icon className="size-6 text-accent" strokeWidth={1.8} aria-hidden />
            <span className="tabular font-display text-sm font-semibold text-muted">
              {String(i + 1).padStart(2, "0")}
            </span>
          </span>
          <h3 className="mt-6 font-display text-lg font-semibold tracking-tight">{title}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">{text}</p>
        </li>
      ))}
    </ol>
  );
}
