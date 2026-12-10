import { Clock, FileText, MessagesSquare } from "lucide-react";
import Image from "next/image";
import { INK_BLUR, media } from "@/config/media";
import { H2, Lead } from "../layout-parts";
import { LeadForm } from "../quote/LeadForm";

const NEXT = [
  { icon: Clock, title: "A reply within 24 hours", text: "A person reads your enquiry, not a bot." },
  {
    icon: MessagesSquare,
    title: "A short call, if useful",
    text: "About 30 minutes, at a time that suits you.",
  },
  { icon: FileText, title: "A written plan and price", text: "People, timeline and cost. No obligation." },
];

/** The short enquiry form near the end of the home page: the essentials only, next to what happens next. */
export function HomeEnquiry({ turnstileSiteKey, nonce }: { turnstileSiteKey?: string; nonce?: string }) {
  const photo = media.serviceCards["dedicated-offshore-talent"];
  return (
    <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-6" data-reveal>
        <H2>
          The time to start is <span className="text-brand">now</span>
        </H2>
        <Lead className="mt-5 max-w-lg">
          Tell us what you need in a few sentences. We will come back with honest next steps and a clear
          price.
        </Lead>
        <ul className="mt-9 space-y-5">
          {NEXT.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon className="size-5" strokeWidth={1.9} aria-hidden />
              </span>
              <span>
                <span className="block font-display font-semibold tracking-tight">{title}</span>
                <span className="mt-0.5 block text-[15px] text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        {photo ? (
          <div className="relative mt-10 hidden aspect-[16/9] overflow-hidden rounded-3xl bg-ink-900 lg:block">
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              placeholder="blur"
              blurDataURL={INK_BLUR}
              className="object-cover"
            />
          </div>
        ) : null}
      </div>
      <div
        id="enquiry"
        className="scroll-mt-28 rounded-3xl border border-border bg-surface p-6 shadow-lift sm:p-9 lg:col-span-6"
        data-reveal="1"
      >
        <h2 className="font-display text-2xl font-semibold tracking-tight">Send us your requirement</h2>
        <p className="mt-1.5 mb-7 text-[15px] text-muted">It takes about a minute.</p>
        <LeadForm mode="simple" turnstileSiteKey={turnstileSiteKey} nonce={nonce} />
      </div>
    </div>
  );
}
