import { ArrowRight, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand } from "@/components/marketing/CtaBand";
import { Faq } from "@/components/marketing/Faq";
import { RichText } from "@/components/marketing/guides/RichText";
import { Container, Section } from "@/components/marketing/layout-parts";
import { PageHeader } from "@/components/marketing/PageHeader";
import { absolute, JsonLd, ORGANIZATION_ID, pageMeta } from "@/components/marketing/seo";
import { getGuide, guides, plainText, readingMinutes, type GuideBlock } from "@/config/guides";
import { getService } from "@/config/services";
import { formatGuideDate } from "../format";

type Props = { params: Promise<{ slug: string }> };

const anchor = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const meta = pageMeta({
    title: guide.metaTitle,
    description: guide.description,
    path: `/guides/${guide.slug}`,
  });
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      publishedTime: guide.published,
      modifiedTime: guide.updated,
    },
  };
}

function Block({ block }: { block: GuideBlock }) {
  switch (block.type) {
    case "h2":
      return (
        <h2
          id={anchor(block.text)}
          className="mt-14 scroll-mt-28 font-display text-2xl font-semibold tracking-tight sm:text-[1.75rem]"
        >
          {block.text}
        </h2>
      );
    case "p":
      return (
        <p className="mt-5 text-[17px] leading-[1.75]">
          <RichText text={block.text} />
        </p>
      );
    case "ul":
    case "ol": {
      const List = block.type;
      return (
        <List
          className={`mt-5 space-y-2.5 pl-6 text-[17px] leading-[1.7] marker:text-brand ${
            block.type === "ul" ? "list-disc" : "list-decimal marker:font-semibold"
          }`}
        >
          {block.items.map((item) => (
            <li key={item} className="pl-1.5">
              <RichText text={item} />
            </li>
          ))}
        </List>
      );
    }
    case "note":
      return (
        <p className="mt-6 flex gap-3 rounded-2xl bg-canvas p-5 text-[15px] leading-relaxed text-muted">
          <Info className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} aria-hidden />
          <span>
            <RichText text={block.text} />
          </span>
        </p>
      );
    case "table":
      return (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[32rem] border-collapse text-left text-[15px]">
            <thead className="bg-canvas">
              <tr>
                {block.head.map((h, i) => (
                  <th key={i} scope="col" className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")} className="border-t border-border">
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="px-4 py-3 font-medium">
                        {cell}
                      </th>
                    ) : (
                      <td key={i} className="px-4 py-3 text-muted">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const path = `/guides/${guide.slug}`;
  const headings = guide.blocks.filter((b) => b.type === "h2");
  const related = guides.filter((g) => g.slug !== guide.slug).slice(0, 3);
  const services = guide.services.map((s) => getService(s)).filter((s) => s !== undefined);
  const minutes = readingMinutes(guide);

  return (
    <>
      <PageHeader
        compact
        title={guide.title}
        intro={guide.description}
        crumbs={[
          { name: "Guides", path: "/guides" },
          { name: guide.title, path },
        ]}
      />
      <Section className="py-12 sm:py-16 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <aside className="lg:order-last lg:col-span-4">
            <div className="space-y-8 lg:sticky lg:top-28">
              <p className="text-sm text-muted">
                {guide.topic} · <time dateTime={guide.updated}>Updated {formatGuideDate(guide.updated)}</time>{" "}
                · {minutes} min read
              </p>
              {headings.length > 2 ? (
                <nav aria-labelledby="toc-title" className="hidden lg:block">
                  <h2 id="toc-title" className="text-sm font-semibold tracking-normal">
                    In this guide
                  </h2>
                  <ol className="mt-3 space-y-2 border-l border-border text-[15px]">
                    {headings.map((h) => (
                      <li key={h.text}>
                        <a
                          href={`#${anchor(h.text)}`}
                          className="-ml-px block border-l border-transparent pl-4 text-muted hover:border-brand hover:text-foreground"
                        >
                          {h.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              ) : null}
              {services.length ? (
                <div className="rounded-2xl bg-canvas p-6">
                  <h2 className="text-sm font-semibold tracking-normal">Related services</h2>
                  <ul className="mt-3 space-y-2">
                    {services.map((s) => (
                      <li key={s.slug}>
                        <Link
                          href={`/services/${s.slug}`}
                          className="text-[15px] font-medium text-accent underline-offset-4 hover:underline"
                        >
                          {s.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </aside>
          <article className="max-w-[46rem] lg:col-span-8">
            {guide.blocks.map((b, i) => (
              <Block key={i} block={b} />
            ))}
            {guide.faqs.length ? (
              <section aria-labelledby="guide-faq" className="mt-16">
                <h2 id="guide-faq" className="mb-6 font-display text-2xl font-semibold tracking-tight">
                  Common questions
                </h2>
                <Faq items={guide.faqs} name="guide-faq" />
              </section>
            ) : null}
          </article>
        </Container>
      </Section>

      <Section tone="canvas" className="py-16 sm:py-20 lg:py-24">
        <Container>
          <h2 className="text-2xl font-semibold tracking-tight">More guides</h2>
          <ul className="mt-6 border-t border-border">
            {related.map((g) => (
              <li key={g.slug} className="border-b border-border">
                <Link href={`/guides/${g.slug}`} className="group flex items-center gap-5 py-6">
                  <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-6">
                    <span className="block font-display text-lg font-semibold tracking-tight sm:w-96 sm:shrink-0">
                      {g.title}
                    </span>
                    <span className="mt-1 block text-[15px] text-muted sm:mt-0">{g.description}</span>
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-muted transition-[translate,color] duration-300 group-hover:translate-x-1.5 group-hover:text-brand"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <CtaBand
        title="Want this handled for you?"
        text="Tell us the role or the work, and we will reply within 24 hours with people, a timeline and a price."
        service={services[0]?.leadService}
      />
      <JsonLd
        data={{
          "@type": "Article",
          headline: guide.title,
          description: guide.description,
          url: absolute(path),
          mainEntityOfPage: absolute(path),
          datePublished: guide.published,
          dateModified: guide.updated,
          articleSection: guide.topic,
          inLanguage: "en",
          author: { "@id": ORGANIZATION_ID() },
          publisher: { "@id": ORGANIZATION_ID() },
          image: absolute("/opengraph-image"),
        }}
      />
      {guide.faqs.length ? (
        <JsonLd
          data={{
            "@type": "FAQPage",
            mainEntity: guide.faqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: plainText(f.answer) },
            })),
          }}
        />
      ) : null}
    </>
  );
}
