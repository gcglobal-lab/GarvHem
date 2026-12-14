import { Calculator, Clock, ShieldCheck, UserCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Container } from "../layout-parts";
import { QuoteLink } from "../quote/QuoteLink";
import { HeroVideo } from "./HeroVideo";
import styles from "./hero.module.css";

const BADGES = [
  { icon: ShieldCheck, label: "NDA-protected" },
  { icon: Clock, label: "Working hours that overlap yours" },
  { icon: UserCheck, label: "Hire, recruit or build" },
];

export function Hero() {
  return (
    <section className="dark relative isolate flex min-h-[min(100svh,64rem)] flex-col overflow-hidden bg-ink-950 text-white">
      <HeroVideo />
      <Container className="relative flex flex-1 flex-col items-center justify-end pt-32 pb-8 text-center sm:pt-36">
        <h1
          className={`${styles.rise} text-[clamp(2.1rem,3.7vw,3.9rem)] leading-[1.05] font-semibold tracking-[-0.02em] text-shadow-lg/40 lg:whitespace-nowrap`}
        >
          Hire Remote Professionals for Your Business
        </h1>
        <p
          className={`${styles.rise2} mt-5 max-w-[50rem] text-[17px] leading-relaxed text-white/90 text-shadow-md/40 sm:text-lg`}
        >
          Dedicated staff managed by us, direct hires onto your payroll, or custom software built for you, at
          an estimated 60–70% less than hiring locally.
        </p>
        <div className={`${styles.rise2} mt-8 flex flex-col justify-center gap-3 min-[480px]:flex-row`}>
          <Button asChild variant="brand" size="lg" className="h-13 px-7">
            <QuoteLink>Get a Quote</QuoteLink>
          </Button>
          <Button asChild variant="glass" size="lg" className="h-13 px-7">
            <Link href="/dedicated-talent#calculator">
              <Calculator aria-hidden />
              Calculate Savings
            </Link>
          </Button>
        </div>
      </Container>
      <Container className="relative pb-8 sm:pb-10">
        <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3 px-14 text-sm text-white/85">
          {BADGES.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2.5">
              <Icon className="size-[18px] text-white/70" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
