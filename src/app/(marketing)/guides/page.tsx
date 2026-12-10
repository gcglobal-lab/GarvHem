import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/marketing/CtaBand";
import { Container, Section } from "@/components/marketing/layout-parts";
import { PageHeader } from "@/components/marketing/PageHeader";
import { absolute, JsonLd, pageMeta } from "@/components/marketing/seo";
import { guides, readingMinutes } from "@/config/guides";
import { formatGuideDate } from "./format";

export const metadata: Metadata = pageMeta({
  title: "Guides to hiring and managing offshore teams",
  description:
    "Practical guides on hiring remote developers and assistants from India, offshore team costs, outsourced bookkeeping, time zones and data security.",
  path: "/guides",
});

export default function GuidesPage() {
  return (
    <>
      <PageHeader
        compact
        title="Guides to hiring and managing offshore teams"
        intro="Plain advice from the work we do every day: what to hire, what it costs, and how to run a team in another time zone."
        crumbs={[{ name: "Guides", path: "/guides" }]}
      />
      <Section className="py-14 sm:py-20 lg:py-24">
        <Container>
          <ul className="grid gap-5 md:grid-cols-2">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/guides/${g.slug}`}
                  className="group flex h-full flex-col rounded-3xl border border-border bg-surface p-7 transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-input hover:shadow-soft sm:p-8"
                >
                  <span className="text-[13px] font-semibold tracking-wide text-brand uppercase">
                    {g.topic}
                  </span>
                  <h2 className="mt-3 font-display text-xl font-semibold tracking-tight sm:text-2xl">
                    {g.title}
                  </h2>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-muted">{g.description}</p>
                  <span className="mt-6 flex items-center justify-between text-[13px] text-muted">
                    <span>
                      <time dateTime={g.updated}>{formatGuideDate(g.updated)}</time> · {readingMinutes(g)} min
                      read
                    </span>
                    <ArrowRight
                      className="size-4.5 transition-[translate,color] duration-300 group-hover:translate-x-1 group-hover:text-brand"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
      <CtaBand
        title="Rather talk it through?"
        text="Tell us what you need and we will reply within 24 hours with a straight answer."
      />
      <JsonLd
        data={{
          "@type": "CollectionPage",
          name: "GARVHEM guides",
          url: absolute("/guides"),
          hasPart: guides.map((g) => ({
            "@type": "Article",
            headline: g.title,
            url: absolute(`/guides/${g.slug}`),
          })),
        }}
      />
    </>
  );
}
