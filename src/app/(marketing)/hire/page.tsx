import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/marketing/CtaBand";
import { RoleFinder, type FinderCategory } from "@/components/marketing/hire/RoleFinder";
import { Container, Section, SplitHeading } from "@/components/marketing/layout-parts";
import { PageHeader } from "@/components/marketing/PageHeader";
import { QuoteLink } from "@/components/marketing/quote/QuoteLink";
import { absolute, JsonLd, pageMeta } from "@/components/marketing/seo";
import { VettingSteps } from "@/components/marketing/VettingSteps";
import { WaysToWork } from "@/components/marketing/WaysToWork";
import { Button } from "@/components/ui/button";
import { formatMoney, PRICING_DISCLAIMER, PRICING_ROLES } from "@/config/pricing";
import { ROLE_COUNT, roleCategories } from "@/config/roles";
import { getService } from "@/config/services";

export const metadata: Metadata = pageMeta({
  title: "Hire remote professionals from India",
  description: `Search ${ROLE_COUNT}+ roles across software, AI, cloud, accounting, admin, marketing, design, engineering, healthcare and legal support. Dedicated, recruited for you, or as a team that builds your software.`,
  path: "/hire",
});

export default function HirePage() {
  const categories: FinderCategory[] = roleCategories.map((c) => {
    const service = getService(c.service);
    if (!service) throw new Error(`Unknown service ${c.service} in roles config`);
    return {
      id: c.id,
      name: c.name,
      summary: c.summary,
      roles: c.roles,
      serviceSlug: service.slug,
      serviceName: service.name,
      leadService: service.leadService,
      fromPrice: formatMoney(PRICING_ROLES[c.pricing].USA.garvhemMonthly, "USA"),
    };
  });

  return (
    <>
      <PageHeader
        title={`${ROLE_COUNT}+ roles. Hired to your brief, not from a bench.`}
        intro="Pick a role to start an enquiry with it filled in. We search for the person who matches your tools, hours and budget, then you interview and decide."
        crumbs={[{ name: "Hire talent", path: "/hire" }]}
        actions={
          <>
            <Button asChild variant="brand" size="lg">
              <QuoteLink service="Dedicated Talent">Tell us the role</QuoteLink>
            </Button>
            <Button asChild variant="glass" size="lg">
              <Link href="/pricing">See pricing</Link>
            </Button>
          </>
        }
      />

      <Section className="pt-0 sm:pt-0 lg:pt-0">
        <Container>
          <RoleFinder categories={categories} />
          <p className="mt-12 text-[13px] text-muted">
            Monthly prices are illustrative figures in USD for one full-time dedicated professional.{" "}
            {PRICING_DISCLAIMER}
          </p>
        </Container>
      </Section>

      <Section tone="canvas">
        <Container>
          <SplitHeading title="Three ways to get the work done" className="mb-12 lg:mb-16">
            Have us employ the person, hire them onto your own payroll, or hand us the whole outcome as a
            software project. You can combine them under one agreement.
          </SplitHeading>
          <WaysToWork />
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

      <CtaBand
        title="Can't find the role? Describe the work instead."
        text="Tell us what needs doing and we will suggest the right person, a team or a piece of software."
        service="Dedicated Talent"
        secondary={{ href: "/pricing", label: "Pricing" }}
      />
      <JsonLd
        data={{
          "@type": "ItemList",
          name: "Roles GARVHEM recruits for",
          url: absolute("/hire"),
          itemListElement: roleCategories.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            url: absolute(`/hire/${c.id}`),
          })),
        }}
      />
    </>
  );
}
