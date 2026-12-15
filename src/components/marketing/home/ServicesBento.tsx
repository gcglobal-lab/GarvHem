import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { INK_BLUR, media } from "@/config/media";
import { services, type Service, type ServiceSlug } from "@/config/services";
import { cn } from "@/lib/utils";
import { SERVICE_ICONS } from "../icons";
import { QuoteLink } from "../quote/QuoteLink";

/**
 * Groups of three: one tall card with two short ones stacked beside it. The tall card changes side in every group,
 * which the grid does by itself from this order. `focus` is the part of the photo that stays in view when cropped.
 */
const LAYOUT: { slug: ServiceSlug; tall?: boolean; focus?: string }[] = [
  { slug: "dedicated-offshore-talent", tall: true, focus: "object-[52%_50%]" },
  { slug: "recruitment", focus: "object-[50%_34%]" },
  { slug: "web-development" },

  { slug: "accounting-bookkeeping" },
  { slug: "custom-software-development", tall: true, focus: "object-[42%_50%]" },
  { slug: "it-support", focus: "object-[50%_30%]" },

  { slug: "cloud-services", tall: true },
  { slug: "it-consulting", focus: "object-[50%_45%]" },
  { slug: "custom-requirements" },
];

export function ServicesBento() {
  return (
    <ul className="grid gap-4 md:auto-rows-[minmax(17rem,auto)] md:grid-cols-2 lg:auto-rows-[minmax(15.25rem,auto)] lg:gap-5">
      {LAYOUT.map(({ slug, tall, focus }, i) => {
        const service = services.find((s) => s.slug === slug)!;
        return (
          <li key={slug} className={cn(tall && "md:row-span-2")} data-reveal={String(i % 3)}>
            {slug === "custom-requirements" ? (
              <CustomCard service={service} />
            ) : (
              <ServiceCard service={service} tall={tall} focus={focus} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ServiceCard({ service, tall, focus }: { service: Service; tall?: boolean; focus?: string }) {
  const Icon = SERVICE_ICONS[service.icon];
  const photo = media.serviceCards[service.slug];
  return (
    <Link
      href={`/services/${service.slug}`}
      className={cn(
        "dark group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-ink-950 p-6 text-white transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift lg:p-7",
        tall ? "min-h-104" : "min-h-72 md:min-h-0",
      )}
    >
      {photo ? (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={tall ? "(min-width: 768px) 60vw, 160vw" : "(min-width: 768px) 50vw, 120vw"}
          placeholder="blur"
          blurDataURL={INK_BLUR}
          className={cn(
            "object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]",
            focus,
          )}
        />
      ) : null}
      {/* Keeps the white text readable over any photo. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 bg-linear-to-t from-ink-950",
          tall
            ? "from-8% via-ink-950/70 via-34% to-transparent to-65%"
            : "from-12% via-ink-950/75 via-45% to-ink-950/5 to-85%",
        )}
      />
      {tall ? null : (
        <span
          aria-hidden
          className="absolute inset-0 hidden bg-linear-to-r from-ink-950/70 to-transparent to-50% lg:block"
        />
      )}
      <span className="relative flex items-start justify-between">
        <span className="grid size-11 place-items-center rounded-xl bg-white text-ink-950 shadow-lift">
          <Icon className="size-5.5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="grid size-9 place-items-center rounded-full bg-white/90 text-ink-950 transition-colors duration-300 group-hover:bg-brand group-hover:text-white">
          <ArrowUpRight className="size-4.5" aria-hidden />
        </span>
      </span>
      <span className="relative block max-w-xl pt-10">
        <span
          className={cn(
            "block font-display leading-tight font-semibold tracking-tight",
            tall ? "text-2xl sm:text-3xl" : "text-xl",
          )}
        >
          {service.name}
        </span>
        <span
          className={cn(
            "mt-2.5 block leading-relaxed text-white/85",
            tall ? "text-[17px]" : "text-[15px] lg:max-w-sm",
          )}
        >
          {service.summary}
        </span>
      </span>
    </Link>
  );
}

function CustomCard({ service }: { service: Service }) {
  const Icon = SERVICE_ICONS[service.icon];
  return (
    <QuoteLink
      service={service.leadService}
      mode="simple"
      title="Tell us what you need"
      description="Describe the work in a few sentences. We will say honestly whether we can do it, within 24 hours."
      className="group flex h-full min-h-60 w-full flex-col justify-between gap-10 rounded-3xl border-2 border-dashed border-input p-6 text-left transition-colors duration-300 hover:border-brand lg:p-7"
    >
      <span className="flex items-start justify-between">
        <span className="grid size-11 place-items-center rounded-xl bg-surface-2">
          <Icon className="size-5.5" strokeWidth={1.75} aria-hidden />
        </span>
        <ArrowUpRight
          className="size-7 text-brand transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden
        />
      </span>
      <span>
        <span className="block font-display text-xl leading-tight font-semibold tracking-tight">
          {service.headline}
        </span>
        <span className="mt-2.5 block text-[15px] leading-relaxed text-muted">
          We will say honestly whether we can do it.
        </span>
      </span>
    </QuoteLink>
  );
}
