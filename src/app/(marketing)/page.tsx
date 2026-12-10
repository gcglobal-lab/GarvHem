import { ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { SavingsCalculator } from "@/components/marketing/calculator/SavingsCalculator";
import { ClientWorkspace } from "@/components/marketing/ClientWorkspace";
import { Faq } from "@/components/marketing/Faq";
import { FounderNote } from "@/components/marketing/FounderNote";
import { ChoiceReel } from "@/components/marketing/home/ChoiceReel";
import { HomeEnquiry } from "@/components/marketing/home/HomeEnquiry";
import { Hero } from "@/components/marketing/home/Hero";
import { IndustriesList } from "@/components/marketing/home/IndustriesList";
import { ProcessVideo } from "@/components/marketing/home/ProcessVideo";
import { ServicesBento } from "@/components/marketing/home/ServicesBento";
import { StatsStrip } from "@/components/marketing/home/StatsStrip";
import { TechMarquee } from "@/components/marketing/home/TechMarquee";
import { Timeline } from "@/components/marketing/home/Timeline";
import { WhyGarvhem } from "@/components/marketing/home/WhyGarvhem";
import { Container, H2, Lead, Section, SplitHeading } from "@/components/marketing/layout-parts";
import { JsonLd, pageMeta } from "@/components/marketing/seo";
import { Slashes } from "@/components/marketing/Slashes";
import { Testimonials } from "@/components/marketing/Testimonials";
import { WaysToWork } from "@/components/marketing/WaysToWork";
import { Button } from "@/components/ui/button";
import { faqs } from "@/config/faq";
import { ROLE_COUNT } from "@/config/roles";
import { site } from "@/config/site";
import { env } from "@/lib/env";

export const metadata: Metadata = pageMeta({
  title: `${site.name} | Offshore staffing and remote developers from India`,
  description:
    "Hire dedicated offshore staff and remote developers from India, recruited to your brief. Plus custom software, bookkeeping and IT support for growing companies.",
  path: "/",
  absoluteTitle: true,
});

const INCLUDED = [
  "Recruiting, skills tests and interviews",
  "HR, payroll and benefits handled",
  "Laptop, internet and workspace",
  "A private workspace with daily work reports",
  "Replacement if the fit is wrong",
];

export default async function HomePage() {
  const h = await headers();
  return (
    <>
      <Hero />

      <section aria-labelledby="choice-title" className="bg-canvas py-16 sm:py-20 lg:py-24">
        <Container>
          <SplitHeading
            title={<span id="choice-title">Why teams choose GARVHEM</span>}
            className="mb-10 lg:mb-14"
          >
            Six things we do differently, shown the way they happen: people you chose, work you can see, and
            costs you can plan.
          </SplitHeading>
        </Container>
        <ChoiceReel />
      </section>

      <StatsStrip />

      <Section tone="canvas" id="ways">
        <Container>
          <SplitHeading title="Hire, recruit or build. Or all three." className="mb-12 lg:mb-16">
            Most providers either lend you staff or build software. GARVHEM does both, and can hire people
            onto your own payroll too, under one agreement and one contact.
          </SplitHeading>
          <WaysToWork />
          <p className="mt-10 text-[15px] text-muted" data-reveal>
            Looking for a specific person?{" "}
            <Link href="/hire" className="font-medium text-accent underline underline-offset-4">
              Search {ROLE_COUNT}+ roles
            </Link>{" "}
            or{" "}
            <Link href="/pricing" className="font-medium text-accent underline underline-offset-4">
              see starting prices
            </Link>
            .
          </p>
        </Container>
      </Section>

      <Section id="services">
        <Container>
          <SplitHeading title="One partner for the work behind your business" className="mb-12 lg:mb-16">
            Hire people, hand over a process or start a project. Everything runs through one contract and one
            contact.
          </SplitHeading>
          <ServicesBento />
        </Container>
      </Section>

      <Section tone="canvas" id="savings">
        <Container className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5" data-reveal>
            <H2>One local salary can pay for a team of three or four</H2>
            <Lead className="mt-5">
              A single local hire carries salary, taxes, benefits, equipment and recruiting fees. We hire
              skilled remote professionals to your exact requirements, for a fraction of that, and look after
              everything around the job.
            </Lead>
            <ul className="mt-8 space-y-3.5">
              {INCLUDED.map((t) => (
                <li key={t} className="flex gap-3">
                  <Check className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={2.5} aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
            <Button asChild variant="primary" size="lg" className="mt-9">
              <Link href="/dedicated-talent">
                How Dedicated Talent works
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
          <div className="lg:col-span-7" data-reveal="1">
            <SavingsCalculator variant="mini" />
          </div>
        </Container>
      </Section>

      <Section tone="ink">
        <Slashes variant="quiet" />
        <Container className="relative">
          <SplitHeading title="From your brief to daily reports in five steps" className="mb-14 lg:mb-20">
            You spend about an hour in total before day one. We do the rest.
          </SplitHeading>
          <Timeline />
        </Container>
      </Section>

      <Section>
        <Container>
          <WhyGarvhem />
        </Container>
      </Section>

      <Section tone="canvas">
        <Container>
          <SplitHeading title="Built around how your industry works" className="mb-12">
            The tools and deadlines differ from one sector to the next. We hire and train for yours.
          </SplitHeading>
          <IndustriesList />
        </Container>
      </Section>

      <Section tone="ink" id="workspace">
        <Container className="relative">
          <ClientWorkspace />
        </Container>
      </Section>

      <Section className="pb-12 sm:pb-16 lg:pb-20">
        <Container>
          <div className="mb-10 max-w-2xl" data-reveal>
            <H2>See how we work</H2>
          </div>
          <div data-reveal="1">
            <ProcessVideo />
          </div>
        </Container>
      </Section>

      <section aria-label="Technologies we work with" className="pb-20 sm:pb-28">
        <TechMarquee />
      </section>

      <Testimonials />

      <Section tone="canvas">
        <Container>
          <FounderNote />
        </Container>
      </Section>

      <Section>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <H2>Questions clients ask first</H2>
              <p className="mt-5 text-muted">
                Something else on your mind?{" "}
                <Link href="/contact" className="font-medium text-accent underline underline-offset-4">
                  Ask us directly
                </Link>
                .
              </p>
            </div>
          </div>
          <Faq items={faqs} className="lg:col-span-8" />
        </Container>
      </Section>

      <Section tone="canvas" id="contact">
        <Container>
          <HomeEnquiry turnstileSiteKey={env().TURNSTILE_SITE_KEY} nonce={h.get("x-nonce") ?? undefined} />
        </Container>
      </Section>
      <JsonLd
        data={{
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }}
      />
    </>
  );
}
