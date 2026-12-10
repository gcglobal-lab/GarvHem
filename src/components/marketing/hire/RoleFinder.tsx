"use client";

import { ArrowUpRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useId, useMemo, useState } from "react";
import type { LeadServiceName } from "@/config/services";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { QuoteLink } from "../quote/QuoteLink";

export type FinderCategory = {
  id: string;
  name: string;
  summary: string;
  roles: string[];
  serviceSlug: string;
  serviceName: string;
  leadService: LeadServiceName;
  /** Already formatted, e.g. "$1,280" */
  fromPrice: string;
};

const ALL = "all";

/** Search and filter the role catalog. Every role opens the enquiry form with the role filled in. */
export function RoleFinder({ categories }: { categories: FinderCategory[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(ALL);
  const deferred = useDeferredValue(query);
  const searchId = useId();

  const results = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    return categories
      .filter((c) => active === ALL || c.id === active)
      .map((c) => ({
        ...c,
        roles: q
          ? c.name.toLowerCase().includes(q)
            ? c.roles
            : c.roles.filter((r) => r.toLowerCase().includes(q))
          : c.roles,
      }))
      .filter((c) => c.roles.length > 0);
  }, [categories, active, deferred]);

  const found = results.reduce((n, c) => n + c.roles.length, 0);

  return (
    <div>
      <div className="sticky top-18 z-10 -mx-5 border-b border-border bg-background/92 px-5 py-4 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative lg:w-96">
            <label htmlFor={searchId} className="sr-only">
              Search roles
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a role, for example bookkeeper"
              autoComplete="off"
              className="h-12 w-full rounded-full border border-input bg-surface pr-11 pl-11 text-[15px] transition-[border-color,box-shadow] placeholder:text-muted/80 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
          <div
            role="group"
            aria-label="Filter by area"
            className="-mx-1 flex scrollbar-thin gap-2 overflow-x-auto px-1 pb-1 lg:flex-1"
          >
            {[{ id: ALL, name: "All areas" }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={active === c.id}
                onClick={() => setActive(c.id)}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium whitespace-nowrap transition-colors",
                  active === c.id
                    ? "border-ink-950 bg-ink-950 text-white dark:border-white dark:bg-white dark:text-ink-950"
                    : "border-border bg-surface text-muted hover:border-input hover:text-foreground",
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-[13px] text-muted" role="status" aria-live="polite">
          {found === 1 ? "1 role" : `${found} roles`}
          {deferred.trim() ? ` match "${deferred.trim()}"` : ""}
        </p>
      </div>

      {results.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-input px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold tracking-tight">Not on the list? Ask anyway.</p>
          <p className="mx-auto mt-3 max-w-md text-muted">
            This list is what clients ask for most, not everything we can find. Describe the role and we will
            tell you within 24 hours whether we can hire for it.
          </p>
          <Button asChild variant="brand" size="lg" className="mt-7">
            <QuoteLink service="Dedicated Talent" role={query.trim() || undefined}>
              Describe the role
            </QuoteLink>
          </Button>
        </div>
      ) : (
        <div className="mt-10 space-y-14">
          {results.map((c) => (
            <section
              key={c.id}
              aria-labelledby={`cat-${c.id}`}
              className="grid gap-6 lg:grid-cols-12 lg:gap-10"
            >
              <div className="lg:col-span-4">
                <div>
                  <h2 id={`cat-${c.id}`} className="text-2xl font-semibold tracking-tight">
                    <Link
                      href={`/hire/${c.id}`}
                      className="rounded decoration-2 underline-offset-4 hover:underline"
                    >
                      {c.name}
                    </Link>
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{c.summary}</p>
                  <p className="mt-4 text-sm">
                    <span className="text-muted">Dedicated, full time, from </span>
                    <span className="font-display text-lg font-semibold">{c.fromPrice}</span>
                    <span className="text-muted"> a month</span>
                  </p>
                  <Link
                    href={`/services/${c.serviceSlug}`}
                    className="mt-3 inline-flex items-center gap-1.5 rounded text-sm font-medium text-accent underline-offset-4 hover:underline"
                  >
                    {c.serviceName}
                    <ArrowUpRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </div>
              <ul className="grid content-start gap-2.5 sm:grid-cols-2 lg:col-span-8 xl:grid-cols-3">
                {c.roles.map((role) => (
                  <li key={role}>
                    <QuoteLink
                      service={c.leadService}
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
