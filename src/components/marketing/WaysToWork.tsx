import { ArrowRight, Check, CodeXml, UserCheck, UserSearch } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { INK_BLUR, media } from "@/config/media";
import { cn } from "@/lib/utils";

const WAYS = [
  {
    key: "hire",
    icon: UserCheck,
    kicker: "Hire",
    title: "A dedicated professional, managed by us",
    text: "They work only for you, in your tools and hours. We employ them and handle HR, payroll, equipment and attendance.",
    points: ["One flat monthly price", "Daily report every working day", "Replacement with no new fee"],
    href: "/services/dedicated-offshore-talent",
    cta: "Dedicated Talent",
  },
  {
    key: "recruit",
    icon: UserSearch,
    kicker: "Recruit",
    title: "The right person, on your own payroll",
    text: "We search, test and interview. You choose, and the person joins your company or employer of record.",
    points: ["Sourcing and skills tests", "Structured interview notes", "Offer and joining support"],
    href: "/services/recruitment",
    cta: "Recruitment",
  },
  {
    key: "build",
    icon: CodeXml,
    kicker: "Build",
    title: "Software made for how you work",
    text: "Internal tools, portals, automation and integrations, delivered in two-week cycles with code you own.",
    points: ["Clickable prototype first", "Fixed price or monthly team", "Support after launch"],
    href: "/services/custom-software-development",
    cta: "Custom software",
  },
] as const;

/** The three ways to work with GARVHEM. Most competitors offer one of them. */
export function WaysToWork({ className }: { className?: string }) {
  return (
    <ol className={cn("grid gap-4 lg:grid-cols-3 lg:gap-5", className)}>
      {WAYS.map((w, i) => {
        const photo = media.ways[w.key];
        const Icon = w.icon;
        return (
          <li key={w.key} data-reveal={String(i)}>
            <Link
              href={w.href}
              className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-input hover:shadow-lift"
            >
              <span className="relative block aspect-[16/9] overflow-hidden bg-ink-900">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 1024px) 33vw, 100vw"
                  placeholder="blur"
                  blurDataURL={INK_BLUR}
                  className="object-cover object-[50%_35%] transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span
                  aria-hidden
                  className="absolute inset-0 bg-linear-to-t from-ink-950/35 to-transparent"
                />
                <span className="absolute bottom-4 left-4 grid size-11 place-items-center rounded-xl bg-surface text-foreground shadow-lift">
                  <Icon className="size-5.5" strokeWidth={1.75} aria-hidden />
                </span>
              </span>
              <span className="flex flex-1 flex-col p-7 sm:p-8">
                <span className="flex items-center gap-3 text-[13px] font-semibold tracking-wide text-brand uppercase">
                  <span className="tabular text-muted">0{i + 1}</span>
                  {w.kicker}
                </span>
                <span className="mt-4 block font-display text-2xl leading-tight font-semibold tracking-tight text-balance">
                  {w.title}
                </span>
                <span className="mt-3 block text-[15px] leading-relaxed text-muted">{w.text}</span>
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
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
