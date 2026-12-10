import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand } from "@/components/marketing/CtaBand";
import { Faq } from "@/components/marketing/Faq";
import { Container, H2, Lead, Section, SplitHeading } from "@/components/marketing/layout-parts";
import { PageHeader } from "@/components/marketing/PageHeader";
import { QuoteLink } from "@/components/marketing/quote/QuoteLink";
import { absolute, JsonLd, ORGANIZATION_ID, pageMeta } from "@/components/marketing/seo";
import { VettingSteps } from "@/components/marketing/VettingSteps";
import { Button } from "@/components/ui/button";
import { formatMoney, PRICING_DISCLAIMER, PRICING_ROLES } from "@/config/pricing";
import { getRoleCategory, roleCategories } from "@/config/roles";
import { getService } from "@/config/services";

type Props = { params: Promise<{ category: string }> };

/** "Software engineering" becomes "software engineering"; "AI and data" and "IT support" keep their capitals. */
const inSentence = (name: string) =>
  /^[A-Z]{2}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);

function load(id: string) {
  const category = getRoleCategory(id);
  if (!category) notFound();
  const service = getService(category.service);
  if (!service) throw new Error(`Unknown service ${category.service} in roles config`);
  const price = PRICING_ROLES[category.pricing];
  return {
    category,
    service,
    fromUsd: formatMoney(price.USA.garvhemMonthly, "USA"),
    fromCad: formatMoney(price.Canada.garvhemMonthly, "Canada"),
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, fromUsd } = load((await params).category);
  return pageMeta({
    title: `Hire ${inSentence(category.name)} talent from India`,
    description: `${category.summary} ${category.roles.length} roles, dedicated full time from ${fromUsd} a month, recruited to your brief.`,
    path: `/hire/${category.id}`,
  });
}

export default async function HireCategoryPage({ params }: Props) {
  const { category, service, fromUsd, fromCad } = load((await params).category);
  const path = `/hire/${category.id}`;
  const crumbs = [
    { name: "Hire talent", path: "/hire" },
    { name: category.name, path },
  ];
  const others = roleCategories.filter((c) => c.id !== category.id);
  const faqs = [
    {
      question: `What does a dedicated ${inSentence(category.name)} professional cost?`,
      answer: `Full time and dedicated to you, from ${fromUsd} a month in the US or ${fromCad} in Canada. That covers salary, HR, payroll, equipment, workspace and reporting. The exact price depends on the role and experience you need. ${PRICING_DISCLAIMER}`,
    },
    {
      question: "How quickly can someone start?",
      answer:
        "It depends on how specialised the role is. We agree a timeline on the first call, send a shortlist when it is ready, and nobody starts until you have interviewed them and said yes.",
    },
    {
      question: "Will they work in my tools and my hours?",
      answer:
        "Yes. They use your accounts, follow your processes and work the overlap with your day that you choose. You see their attendance and a written report of each day's work.",
    },
    {
      question: "What if the person is not the right fit?",
      answer:
        "Tell us and we will recruit a replacement. Handover notes and daily reports mean the new person can pick up where the last one stopped.",
    },
  ];

  return (
    <>
      <PageHeader
        title={category.headline}
        intro={`${category.summary} Choose from ${category.roles.length} roles, recruited to your brief and dedicated to your business.`}
        crumbs={crumbs}
        actions={
          <>
            <Button asChild variant="brand" size="lg">
              <QuoteLink service={service.leadService}>Tell us the role</QuoteLink>
            </Button>
            <Button asChild variant="glass" size="lg">
              <a href="#roles">See all {category.roles.length} roles</a>
            </Button>
          </>
        }
      />

      <Section>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5" data-reveal>
            <H2>What they do for you</H2>
            <Lead className="mt-5">
              Typical day-to-day work. You set the priorities, and every day ends with a written report of
              what got done.
            </Lead>
            <p className="mt-8 text-sm">
              <span className="text-muted">Dedicated, full time, from </span>
              <span className="font-display text-2xl font-semibold">{fromUsd}</span>
              <span className="text-muted"> a month</span>
            </p>
            <Link
              href={`/services/${service.slug}`}
              className="mt-3 inline-flex items-center gap-1.5 rounded text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              About {service.name}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="lg:col-span-7" data-reveal="1">
            <ul className="space-y-4">
              {category.tasks.map((t) => (
                <li key={t} className="flex gap-3.5 text-[17px]">
                  <Check className="mt-1 size-5 shrink-0 text-brand" strokeWidth={2.5} aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
            <h3 className="mt-12 text-sm font-medium tracking-normal text-muted">Tools they commonly use</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {category.tools.map((t) => (
                <li key={t} className="rounded-full border border-border px-3.5 py-1.5 text-sm font-medium">
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13px] text-muted">
              Not on the list? We recruit for the tools you already use.
            </p>
          </div>
        </Container>
      </Section>

      <Section tone="canvas" id="roles" className="scroll-mt-20">
        <Container>
          <SplitHeading title={`${category.name} roles we recruit for`} className="mb-12">
            Pick a role to start an enquiry with it filled in. You interview the shortlist and decide.
          </SplitHeading>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {category.roles.map((role) => (
              <li key={role}>
                <QuoteLink
                  service={service.leadService}
                  role={role}
                  className="group flex h-full items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4.5 py-4 text-[15px] transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-input hover:shadow-soft"
                >
                  <span>{role}</span>
                  <span className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-brand opacity-70 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Hire
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </span>
                </QuoteLink>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section>
        <Container>
          <SplitHeading title="How we decide who you meet" className="mb-12 lg:mb-16">
            You see a short list of people we would hire ourselves, each with test results and interview
            notes.
          </SplitHeading>
          <VettingSteps />
        </Container>
      </Section>

      <Section className="pt-0 sm:pt-0 lg:pt-0">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Common questions</h2>
            <Lead className="mt-4 text-base sm:text-base">
              See every price on the{" "}
              <Link href="/pricing" className="font-medium text-accent underline underline-offset-4">
                pricing page
              </Link>
              .
            </Lead>
          </div>
          <Faq items={faqs} className="lg:col-span-8" />
        </Container>
      </Section>

      <Section tone="canvas" className="py-16 sm:py-20 lg:py-24">
        <Container>
          <h2 className="text-2xl font-semibold tracking-tight">Other areas we hire for</h2>
          <ul className="mt-6 grid border-t border-border sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
            {others.map((c) => (
              <li key={c.id} className="border-b border-border">
                <Link
                  href={`/hire/${c.id}`}
                  className="group flex items-center justify-between gap-4 py-5 font-medium"
                >
                  {c.name}
                  <ArrowRight
                    className="size-4.5 shrink-0 text-muted transition-[translate,color] duration-300 group-hover:translate-x-1 group-hover:text-brand"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <CtaBand
        title={`Need ${inSentence(category.name)} help? Describe the work.`}
        text="Tell us what needs doing and we will suggest the right person or team."
        service={service.leadService}
        secondary={{ href: "/hire", label: "All roles" }}
      />
      <JsonLd
        data={{
          "@type": "Service",
          name: `Remote ${inSentence(category.name)} professionals`,
          description: category.summary,
          url: absolute(path),
          provider: { "@id": ORGANIZATION_ID() },
          areaServed: ["US", "CA"],
          offers: {
            "@type": "Offer",
            priceCurrency: "USD",
            price: PRICING_ROLES[category.pricing].USA.garvhemMonthly,
            description: "Starting monthly price for one full-time dedicated professional",
          },
        }}
      />
    </>
  );
}
