import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { INK_BLUR, media } from "@/config/media";
import { flagship, services, type Service } from "@/config/services";
import { cn } from "@/lib/utils";
import { SERVICE_ICONS } from "../icons";
import { QuoteLink } from "../quote/QuoteLink";
import { Slashes } from "../Slashes";

/** One flagship, seven standard, one invitation across the full width. Sizes follow importance. */
export function ServicesBento() {
  const standard = services.filter((s) => s.slug !== flagship.slug && s.slug !== "custom-requirements");
  const custom = services.find((s) => s.slug === "custom-requirements")!;
  const FlagIcon = SERVICE_ICONS[flagship.icon];
  const flagPhoto = media.serviceCards[flagship.slug];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
      <li className="sm:col-span-2" data-reveal="0">
        <Link
          href={`/services/${flagship.slug}`}
          className="dark group relative flex h-full min-h-84 flex-col overflow-hidden rounded-3xl bg-ink-950 p-7 text-white transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-10"
        >
          {flagPhoto ? (
            <>
              <Image
                src={flagPhoto.src}
                alt={flagPhoto.alt}
                fill
                sizes="(min-width: 1024px) 66vw, 100vw"
                placeholder="blur"
                blurDataURL={INK_BLUR}
                className="object-cover object-[60%_30%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              {/* Keeps the white text readable over the photo. */}
              <span
                aria-hidden
                className="absolute inset-0 bg-linear-to-t from-ink-950 via-ink-950/60 to-ink-950/10 sm:bg-linear-to-r sm:from-ink-950/95 sm:via-ink-950/60 sm:to-transparent"
              />
            </>
          ) : (
            <Slashes />
          )}
          <FlagIcon className="relative size-8" strokeWidth={1.75} aria-hidden />
          <span className="relative mt-auto flex flex-col gap-6 pt-16 lg:flex-row lg:items-end lg:justify-between">
            <span className="block max-w-lg">
              <span className="block font-display text-3xl font-semibold tracking-[-0.015em] sm:text-4xl">
                {flagship.name}
              </span>
              <span className="mt-3 block text-[17px] leading-relaxed text-white/80">{flagship.summary}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 font-medium">
              Explore
              <ArrowRight
                className="size-5 transition-transform duration-300 group-hover:translate-x-1.5"
                aria-hidden
              />
            </span>
          </span>
        </Link>
      </li>
      {standard.map((s, i) => (
        <li key={s.slug} data-reveal={String((i + 1) % 3)}>
          <ServiceCard service={s} />
        </li>
      ))}
      <li className="lg:col-span-3" data-reveal="2">
        <QuoteLink
          service={custom.leadService}
          mode="simple"
          title="Tell us what you need"
          description="Describe the work in a few sentences. We will say honestly whether we can do it, within 24 hours."
          className="group flex h-full flex-col justify-between gap-10 rounded-3xl border-2 border-dashed border-input p-7 transition-colors duration-300 hover:border-brand sm:p-8"
        >
          <span className="font-display text-2xl leading-tight font-semibold tracking-tight">
            {custom.headline}
          </span>
          <span className="flex items-end justify-between gap-4 text-[15px] text-muted">
            We will say honestly whether we can do it.
            <ArrowUpRight
              className="size-6 shrink-0 text-brand transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
          </span>
        </QuoteLink>
      </li>
    </ul>
  );
}

function ServiceCard({ service, className }: { service: Service; className?: string }) {
  const Icon = SERVICE_ICONS[service.icon];
  const photo = media.serviceCards[service.slug];
  return (
    <Link
      href={`/services/${service.slug}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-input hover:shadow-lift",
        className,
      )}
    >
      {photo ? (
        <span className="relative block aspect-[16/9] overflow-hidden bg-ink-900">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            placeholder="blur"
            blurDataURL={INK_BLUR}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <span aria-hidden className="absolute inset-0 bg-linear-to-t from-ink-950/35 to-transparent" />
          <span className="absolute bottom-4 left-4 grid size-11 place-items-center rounded-xl bg-surface text-foreground shadow-lift">
            <Icon className="size-5.5" strokeWidth={1.75} aria-hidden />
          </span>
          <span className="absolute top-4 right-4 grid size-9 place-items-center rounded-full bg-surface/90 backdrop-blur">
            <ArrowUpRight
              className="size-4.5 text-foreground transition-[translate,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
              aria-hidden
            />
          </span>
        </span>
      ) : null}
      <span className="flex flex-1 flex-col p-7 sm:p-8">
        {photo ? null : (
          <span className="mb-7 flex items-start justify-between sm:mb-12">
            <Icon className="size-7 text-foreground" strokeWidth={1.75} aria-hidden />
            <ArrowUpRight
              className="size-5 text-muted transition-[translate,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
              aria-hidden
            />
          </span>
        )}
        <span className="font-display text-xl font-semibold tracking-tight">{service.name}</span>
        <span className="mt-2 text-[15px] leading-relaxed text-muted">{service.summary}</span>
      </span>
    </Link>
  );
}
