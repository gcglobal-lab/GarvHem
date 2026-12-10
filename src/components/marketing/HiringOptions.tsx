import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Service } from "@/config/services";
import { cn } from "@/lib/utils";
import { QuoteLink } from "./quote/QuoteLink";
import { Slashes } from "./Slashes";

const OPTIONS = [
  {
    name: "Full-time hire",
    hours: "About 176 hours a month",
    schedule: "8 hours a day, 5 days a week",
    share: 1,
    points: [
      "Works only for you, on your payroll",
      "Hours set around your time zone",
      "Shortlist of tested candidates",
      "Offer and joining support",
    ],
    cta: "Hire full time",
    featured: true,
  },
  {
    name: "Part-time hire",
    hours: "About 88 hours a month",
    schedule: "4 hours a day, 5 days a week",
    share: 0.5,
    points: [
      "Same search and testing as full time",
      "For roles that do not fill a day yet",
      "Easy to move to full time later",
      "Offer and joining support",
    ],
    cta: "Hire part time",
    featured: false,
  },
  {
    name: "Flexible hours",
    hours: "Hours agreed each month",
    schedule: "Contract or hourly arrangement",
    share: 0.3,
    points: [
      "For uneven or occasional work",
      "Candidates open to flexible contracts",
      "Terms agreed before anyone starts",
      "Subject to candidate availability",
    ],
    cta: "Hire flexibly",
    featured: false,
  },
] as const;

/** A small ring showing how much of a full working month the option covers. Decorative. */
function HoursDial({ share, featured }: { share: number; featured: boolean }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 64 64" className="size-16" aria-hidden focusable="false">
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        strokeWidth="6"
        className={featured ? "stroke-white/12" : "stroke-foreground/8"}
      />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${c * share} ${c}`}
        transform="rotate(-90 32 32)"
        className="stroke-brand"
      />
      <path
        d="M32 20v12l7 5"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={featured ? "stroke-white" : "stroke-foreground"}
      />
    </svg>
  );
}

/** Hiring options for recruitment: how many hours the person you hire will work for you. */
export function HiringOptions({
  leadService,
  className,
}: {
  leadService: Service["leadService"];
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-4 md:grid-cols-3 lg:gap-5", className)}>
      {OPTIONS.map((o, i) => (
        <li
          key={o.name}
          data-reveal={String(i)}
          className={cn(
            "relative flex flex-col overflow-hidden rounded-3xl p-7 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-8",
            o.featured ? "dark bg-ink-950 text-white" : "border border-border bg-surface",
          )}
        >
          {o.featured ? <Slashes variant="quiet" /> : null}
          <span className="relative flex items-start justify-between">
            <HoursDial share={o.share} featured={o.featured} />
            {o.featured ? (
              <span className="rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">
                Most common
              </span>
            ) : null}
          </span>
          <h3 className="relative mt-6 font-display text-2xl font-semibold tracking-tight">{o.name}</h3>
          <p className="relative mt-2 font-medium">{o.hours}</p>
          <p className={cn("relative text-[15px]", o.featured ? "text-white/70" : "text-muted")}>
            {o.schedule}
          </p>
          <ul
            className={cn(
              "relative mt-6 space-y-3 border-t pt-6 text-[15px]",
              o.featured ? "border-white/12" : "border-border",
            )}
          >
            {o.points.map((p) => (
              <li key={p} className="flex gap-2.5">
                <Check className="mt-0.5 size-4.5 shrink-0 text-brand" strokeWidth={2.5} aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <span className="relative mt-auto pt-8">
            <Button asChild variant={o.featured ? "brand" : "outline"} size="lg" className="w-full">
              <QuoteLink
                service={leadService}
                mode="hire"
                topic={o.name}
                title={o.cta}
                description={`${o.hours}, ${o.schedule.toLowerCase()}. Tell us about the role. We reply within 24 hours.`}
              >
                {o.cta}
                <ArrowRight aria-hidden />
              </QuoteLink>
            </Button>
          </span>
        </li>
      ))}
    </ul>
  );
}
