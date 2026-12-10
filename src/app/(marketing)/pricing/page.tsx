import { Check, Minus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SavingsCalculator } from "@/components/marketing/calculator/SavingsCalculator";
import { CtaBand } from "@/components/marketing/CtaBand";
import { Faq } from "@/components/marketing/Faq";
import { Container, H2, Lead, Section, SlashMark, SplitHeading } from "@/components/marketing/layout-parts";
import { PageHeader } from "@/components/marketing/PageHeader";
import { QuoteLink } from "@/components/marketing/quote/QuoteLink";
import { JsonLd, pageMeta } from "@/components/marketing/seo";
import { Slashes } from "@/components/marketing/Slashes";
import { Button } from "@/components/ui/button";
import { Table } from "@/components/ui/misc";
import type { FaqItem } from "@/config/faq";
import {
  estimateSavings,
  formatMoney,
  ON_COST_NOTE,
  PRICING_DISCLAIMER,
  PRICING_ROLE_NAMES,
  PRICING_ROLES,
} from "@/config/pricing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMeta({
  title: "Offshore staffing pricing and monthly rates",
  description:
    "Flat monthly prices for dedicated remote professionals, fixed-price software and web projects, and recruitment fees agreed up front. Compare roles in USD and CAD.",
  path: "/pricing",
});

/** 40 hours a week averaged over a year. Used only to show an approximate hourly figure. */
const HOURS_PER_MONTH = (40 * 52) / 12;

const MODELS = [
  {
    name: "Full time",
    hours: "40 hours a week",
    text: "One professional who works only for you, in the hours you choose.",
    price: "Flat monthly rate",
    points: [
      "Dedicated, never shared",
      "Daily report and recorded hours",
      "HR, payroll and equipment included",
    ],
    featured: true,
  },
  {
    name: "Part time",
    hours: "20 hours a week",
    text: "The same dedicated model for roles that do not fill a day yet.",
    price: "Flat monthly rate",
    points: ["Same person every week", "Move to full time any month", "Same reporting and support"],
    featured: false,
  },
  {
    name: "Hourly",
    hours: "Hours you use",
    text: "For occasional or uneven work that is hard to size in advance.",
    price: "Hourly rate",
    points: ["Billed on logged hours", "Task-level time records", "Good for testing a role first"],
    featured: false,
  },
  {
    name: "Project",
    hours: "Agreed scope",
    text: "Websites, custom software, migrations and audits with a written scope.",
    price: "Fixed price",
    points: ["Price agreed before work starts", "Two-week demos", "Code and accounts in your name"],
    featured: false,
  },
] as const;

const COMMITMENTS = [
  ["You interview first", "Nobody starts on your work and nothing is billed until you approve the person."],
  ["Month to month", "After a short initial period agreed in writing. Grow, shrink or stop with notice."],
  ["Replacement with no new fee", "If the fit is wrong, we find someone else and hand over their notes."],
  ["No hidden line items", "The monthly rate covers salary, payroll, HR, equipment, office and management."],
  ["Your work stays yours", "NDA before you share anything. Intellectual property is assigned to you."],
  ["A reply within 24 hours", "Every enquiry, with a written quote before you commit to anything."],
] as const;

type Cell = boolean | string;
const ALTERNATIVES: { label: string; freelance: Cell; agency: Cell; devshop: Cell; garvhem: Cell }[] = [
  {
    label: "Works only for you",
    freelance: "Often split across clients",
    agency: true,
    devshop: "Shared team",
    garvhem: true,
  },
  { label: "Vetting done for you", freelance: false, agency: true, devshop: "Not applicable", garvhem: true },
  {
    label: "HR, payroll and equipment handled",
    freelance: false,
    agency: "Usually",
    devshop: true,
    garvhem: true,
  },
  {
    label: "Written report every working day",
    freelance: false,
    agency: "Rarely",
    devshop: "Weekly at best",
    garvhem: true,
  },
  { label: "You direct the work day to day", freelance: true, agency: true, devshop: false, garvhem: true },
  { label: "Can also build software for you", freelance: false, agency: false, devshop: true, garvhem: true },
  {
    label: "Can recruit onto your own payroll",
    freelance: false,
    agency: "Some",
    devshop: false,
    garvhem: true,
  },
  {
    label: "Replacement if it does not work",
    freelance: "Start again",
    agency: "Varies",
    devshop: "Not applicable",
    garvhem: "No new fee",
  },
];

const PRICING_FAQS: FaqItem[] = [
  {
    question: "Why are these prices ranges and not exact?",
    answer:
      "The rate depends on seniority, specialist tools, hours of overlap and how many people you hire. The figures here are starting points for a mid-level professional. You receive an exact written quote after a short call.",
  },
  {
    question: "Is there a setup or recruiting fee for dedicated talent?",
    answer:
      "No. Recruiting, testing and interviewing are included in the monthly rate. You pay only once the person you approved starts.",
  },
  {
    question: "How is recruitment for my own payroll priced?",
    answer:
      "As a one-time fee per hire, agreed in writing before the search starts and based on the role and salary. Hiring several roles at once lowers the fee per person.",
  },
  {
    question: "How is custom software priced?",
    answer:
      "After a short discovery and a clickable prototype, you get a fixed price and timeline for the first release. For an open roadmap, a dedicated product team is billed monthly instead.",
  },
  {
    question: "Which currency do you invoice in?",
    answer:
      "Prices are quoted in USD or CAD. Dedicated professionals are invoiced once a month.",
  },
];

const ROLES = PRICING_ROLE_NAMES.filter((r) => r !== "Custom");

export default function PricingPage() {
  const example = estimateSavings({ role: "Developer", country: "USA", headcount: 1 });
  return (
    <>
      <PageHeader
        title="Prices you can see before you call"
        intro="One flat monthly rate per dedicated professional, fixed prices for projects, and recruitment fees agreed before we start. No setup fee and no long lock-in."
        crumbs={[{ name: "Pricing", path: "/pricing" }]}
        actions={
          <>
            <Button asChild variant="brand" size="lg">
              <QuoteLink>Get an exact quote</QuoteLink>
            </Button>
            <Button asChild variant="glass" size="lg">
              <Link href="#calculator">Compare with a local hire</Link>
            </Button>
          </>
        }
      />

      <Section>
        <Container>
          <SplitHeading title="Choose how you want to pay" className="mb-12 lg:mb-16">
            Every model includes a GARVHEM manager, NDA-protected work and a written record of what was done.
          </SplitHeading>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
            {MODELS.map((m, i) => (
              <li
                key={m.name}
                data-reveal={String(i % 4)}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-3xl p-7",
                  m.featured ? "dark bg-ink-950 text-white" : "border border-border bg-surface",
                )}
              >
                {m.featured ? <Slashes variant="quiet" /> : null}
                <span className="relative flex items-center justify-between">
                  <h3 className="font-display text-2xl font-semibold tracking-tight">{m.name}</h3>
                  {m.featured ? (
                    <span className="rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">
                      Recommended
                    </span>
                  ) : null}
                </span>
                <p className="relative mt-1 text-sm text-muted">{m.hours}</p>
                <p className="relative mt-5 text-[15px] leading-relaxed text-muted">{m.text}</p>
                <p className="relative mt-6 border-t border-border pt-5 font-display text-lg font-semibold">
                  {m.price}
                </p>
                <ul className="relative mt-4 space-y-2.5 text-[15px]">
                  {m.points.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <Check className="mt-0.5 size-4.5 shrink-0 text-brand" strokeWidth={2.5} aria-hidden />
                      {p}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="canvas" id="rates">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4" data-reveal>
              <H2>Starting rates for one full-time professional</H2>
              <Lead className="mt-5">
                All-inclusive monthly prices for a mid-level hire. Senior and specialist roles cost more; so
                does full overlap with a late time zone.
              </Lead>
              <p className="mt-6 text-[15px] text-muted">
                A developer at {formatMoney(example.garvhemPerHire, "USA")} a year compares with about{" "}
                {formatMoney(example.localPerHire, "USA")} for a local hire. {ON_COST_NOTE}
              </p>
              <Button asChild variant="outline" className="mt-7">
                <Link href="/hire">Browse all roles</Link>
              </Button>
            </div>
            <div className="lg:col-span-8" data-reveal="1">
              <div className="overflow-x-auto rounded-3xl border border-border bg-surface shadow-soft">
                <Table label="Starting monthly rates by role" className="min-w-[36rem] text-[15px]">
                  <thead>
                    <tr className="text-left text-[13px] text-muted">
                      <th scope="col" className="px-6 py-4 font-medium">
                        Role
                      </th>
                      <th scope="col" className="px-6 py-4 font-medium">
                        USD, per month
                      </th>
                      <th scope="col" className="px-6 py-4 font-medium">
                        About per hour
                      </th>
                      <th scope="col" className="px-6 py-4 font-medium">
                        CAD, per month
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROLES.map((r) => {
                      const rate = PRICING_ROLES[r];
                      return (
                        <tr key={r} className="border-t border-border">
                          <th scope="row" className="px-6 py-4.5 text-left font-medium">
                            {r}
                          </th>
                          <td className="tabular px-6 py-4.5">
                            <span className="text-muted">from </span>
                            <span className="font-display text-lg font-semibold">
                              {formatMoney(rate.USA.garvhemMonthly, "USA")}
                            </span>
                          </td>
                          <td className="tabular px-6 py-4.5 text-muted">
                            {formatMoney(Math.round(rate.USA.garvhemMonthly / HOURS_PER_MONTH), "USA")}
                          </td>
                          <td className="tabular px-6 py-4.5">
                            <span className="text-muted">from </span>
                            {formatMoney(rate.Canada.garvhemMonthly, "Canada")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
              <p className="mt-4 text-[13px] text-muted">
                Illustrative planning figures, not a quote. Hourly figures divide the monthly rate by{" "}
                {Math.round(HOURS_PER_MONTH)} hours. {PRICING_DISCLAIMER}
              </p>
            </div>
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <SplitHeading title="What we commit to in writing" className="mb-12 lg:mb-16">
            The same terms for one person or a team of twenty.
          </SplitHeading>
          <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {COMMITMENTS.map(([t, d], i) => (
              <li key={t} className="border-t border-border pt-5" data-reveal={String(i % 3)}>
                <p className="flex items-center gap-3 font-display text-[17px] font-semibold tracking-tight">
                  <SlashMark />
                  {t}
                </p>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted">{d}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="canvas">
        <Container>
          <SplitHeading title="How GARVHEM compares with the usual options" className="mb-12">
            A general comparison of each model, not of any one company. Individual providers vary.
          </SplitHeading>
          <div
            className="overflow-x-auto rounded-3xl border border-border bg-surface shadow-soft"
            data-reveal
          >
            <Table
              label="GARVHEM compared with freelancers, staffing agencies and software agencies"
              className="min-w-[48rem] text-[15px]"
            >
              <thead>
                <tr className="text-left">
                  <th scope="col" className="w-[26%] px-6 py-5">
                    <span className="sr-only">Topic</span>
                  </th>
                  <th scope="col" className="px-5 py-5 text-sm font-medium text-muted">
                    Freelance marketplace
                  </th>
                  <th scope="col" className="px-5 py-5 text-sm font-medium text-muted">
                    Staffing agency
                  </th>
                  <th scope="col" className="px-5 py-5 text-sm font-medium text-muted">
                    Software agency
                  </th>
                  <th scope="col" className="bg-ink-950 px-5 py-5 font-display font-semibold text-white">
                    GARVHEM
                  </th>
                </tr>
              </thead>
              <tbody>
                {ALTERNATIVES.map((r) => (
                  <tr key={r.label} className="border-t border-border">
                    <th scope="row" className="px-6 py-4 text-left align-top font-medium">
                      {r.label}
                    </th>
                    <CompareCell value={r.freelance} />
                    <CompareCell value={r.agency} />
                    <CompareCell value={r.devshop} />
                    <CompareCell value={r.garvhem} highlight />
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Container>
      </Section>

      <Section id="calculator">
        <Container>
          <SplitHeading title="Work out your own numbers" className="mb-12">
            Pick a role, a country and a team size to compare with hiring locally.
          </SplitHeading>
          <SavingsCalculator variant="full" />
        </Container>
      </Section>

      <Section tone="canvas">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <H2>Pricing questions</H2>
          </div>
          <Faq items={PRICING_FAQS} name="pricing-faq" className="lg:col-span-8" />
        </Container>
      </Section>

      <CtaBand
        title="Get an exact price in 24 hours"
        text="Tell us the role or the project. You will get a written quote, a realistic start date and no pressure to sign."
        secondary={{ href: "/hire", label: "Browse roles" }}
      />
      <JsonLd
        data={{
          "@type": "FAQPage",
          mainEntity: PRICING_FAQS.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }}
      />
    </>
  );
}

function CompareCell({ value, highlight }: { value: Cell; highlight?: boolean }) {
  const base = cn("px-5 py-4 align-top", highlight ? "bg-ink-950 text-white" : "text-muted");
  if (typeof value === "string") return <td className={base}>{value}</td>;
  return (
    <td className={base}>
      {value ? (
        <Check
          className={cn("size-5", highlight ? "text-signal" : "text-success")}
          strokeWidth={2.5}
          aria-hidden
        />
      ) : (
        <Minus className="size-5 text-muted/70" aria-hidden />
      )}
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </td>
  );
}
