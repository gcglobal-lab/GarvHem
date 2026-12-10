import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const WAYS = [
  {
    kicker: "Hire",
    title: "A dedicated professional, managed by us",
    text: "They work only for you, in your tools and hours. We employ them and handle HR, payroll, equipment and attendance.",
    points: ["One flat monthly price", "Daily report every working day", "Replacement with no new fee"],
    href: "/services/dedicated-offshore-talent",
    cta: "Dedicated Talent",
    featured: true,
  },
  {
    kicker: "Recruit",
    title: "The right person, on your own payroll",
    text: "We search, test and interview. You choose, and the person joins your company or employer of record.",
    points: ["Sourcing and skills tests", "Structured interview notes", "Offer and joining support"],
    href: "/services/recruitment",
    cta: "Recruitment",
    featured: false,
  },
  {
    kicker: "Build",
    title: "Software made for how you work",
    text: "Internal tools, portals, automation and integrations, delivered in two-week cycles with code you own.",
    points: ["Clickable prototype first", "Fixed price or monthly team", "Support after launch"],
    href: "/services/custom-software-development",
    cta: "Custom software",
    featured: false,
  },
] as const;

/** The three ways to work with GARVHEM. Most competitors offer one of them. */
export function WaysToWork({ className }: { className?: string }) {
  return (
    <ol className={cn("grid gap-4 lg:grid-cols-3 lg:gap-5", className)}>
      {WAYS.map((w, i) => (
        <li key={w.kicker} data-reveal={String(i)}>
          <Link
            href={w.href}
            className={cn(
              "group flex h-full flex-col rounded-3xl p-7 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-8",
              w.featured ? "dark bg-ink-950 text-white" : "border border-border bg-surface",
            )}
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold tracking-wide text-brand uppercase">
              <span className="tabular text-muted">0{i + 1}</span>
              {w.kicker}
            </span>
            <span className="mt-6 block font-display text-2xl leading-tight font-semibold tracking-tight">
              {w.title}
            </span>
            <span
              className={cn(
                "mt-3 block text-[15px] leading-relaxed",
                w.featured ? "text-white/80" : "text-muted",
              )}
            >
              {w.text}
            </span>
            <ul className="mt-6 space-y-2.5 text-[15px]">
              {w.points.map((p) => (
                <li key={p} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4.5 shrink-0 text-brand" strokeWidth={2.5} aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
            <span className="mt-auto inline-flex items-center gap-2 pt-8 font-medium">
              {w.cta}
              <ArrowRight
                className="size-4.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden
              />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
