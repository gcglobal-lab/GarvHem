"use client";

import { domAnimation, LazyMotion, m, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, FileText, Paperclip, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch, type FieldPath, type Resolver } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { LeadServiceName } from "@/config/services";
import { cn, formatBytes } from "@/lib/utils";
import { BUDGETS, HEARD_FROM, LEAD_SERVICES } from "@/lib/validators/lead-options";
import type { LeadData, LeadInput } from "@/lib/validators/leads";
import { Turnstile, type TurnstileHandle } from "./Turnstile";

const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = ["pdf", "docx", "png", "jpg", "jpeg", "webp", "gif"];
const ACCEPT = FILE_TYPES.map((t) => `.${t}`).join(",");

type ApiResult =
  { ok: true } | { ok: false; error: string; code: string; fieldErrors?: Record<string, string> };
const FIELD_NAMES: FieldPath<LeadInput>[] = [
  "fullName",
  "email",
  "company",
  "phone",
  "services",
  "rolesNeeded",
  "headcount",
  "budgetRange",
  "startDate",
  "requirement",
  "heardFrom",
];

// The validation library is fetched when somebody starts filling in the form, not with the page.
let validation: Promise<Resolver<LeadInput, unknown, LeadData>> | undefined;
const loadValidation = () =>
  (validation ??= Promise.all([import("@hookform/resolvers/zod"), import("@/lib/validators/leads")])
    .then(([{ zodResolver }, { leadSchema }]) => zodResolver(leadSchema))
    .catch((error: unknown) => {
      validation = undefined; // try again on the next interaction
      throw error;
    }));
const lazyResolver: Resolver<LeadInput, unknown, LeadData> = async (...args) =>
  (await loadValidation())(...args);

/**
 * full: the contact page and the general dialog. Essentials first, everything else behind "Add more detail".
 * simple: name, email, phone, what you need and a message. For the home page and focused dialogs.
 * hire: for a hiring option (full time, part time, flexible): the role, how many and when.
 */
export type LeadFormMode = "full" | "simple" | "hire";

export type LeadFormProps = {
  service?: LeadServiceName;
  role?: string;
  mode?: LeadFormMode;
  /** What the enquiry is about, for example "Full-time hire". Shown on the form and sent with the message. */
  topic?: string;
  turnstileSiteKey?: string;
  nonce?: string;
  /** Set in the dialog: shows a close button on the success screen. */
  onDone?: () => void;
  className?: string;
};

/** Services where we hire people for the client, so roles and headcount matter. */
const isPeopleService = (s: string) => s === "Dedicated Talent" || s === "Recruitment & Direct Hire";

const control = "h-12 rounded-xl bg-surface-2/50 px-4 text-[15px] focus-visible:bg-surface";

export function LeadForm({
  service,
  role,
  mode = "full",
  topic,
  turnstileSiteKey,
  nonce,
  onDone,
  className,
}: LeadFormProps) {
  const pathname = usePathname();
  const started = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const turnstile = useRef<TurnstileHandle>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [more, setMore] = useState(false);
  const [sentTo, setSentTo] = useState<{ name: string; email: string }>();

  useEffect(() => {
    started.current = performance.now();
  }, []);

  const hire = mode === "hire";
  const fixedService: LeadServiceName | undefined = hire ? (service ?? "Recruitment & Direct Hire") : service;

  const form = useForm<LeadInput, unknown, LeadData>({
    resolver: lazyResolver,
    defaultValues: {
      fullName: "",
      email: "",
      company: "",
      phone: "",
      services: fixedService ? [fixedService] : [],
      rolesNeeded: role ?? "",
      headcount: hire ? "1" : "",
      budgetRange: "",
      startDate: "",
      requirement: "",
      heardFrom: "",
      consent: true,
      sourcePage: pathname,
    },
  });
  const { register, handleSubmit, setError, formState } = form;
  const errors = formState.errors;
  const services = useWatch({ control: form.control, name: "services" });
  const wantsTalent = hire || (services?.some(isPeopleService) ?? false);
  const showDetails = mode === "full" && (more || Boolean(file));

  function pickFile(next: File | undefined) {
    setFileError(undefined);
    if (!next) return;
    const ext = next.name.toLowerCase().split(".").pop() ?? "";
    if (!FILE_TYPES.includes(ext)) setFileError("Use a PDF, DOCX or image file.");
    else if (next.size > MAX_FILE) setFileError("Maximum size is 10 MB.");
    else return setFile(next);
    clearFile();
  }
  function clearFile() {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function submit(data: LeadData) {
    setFailure(undefined);
    if (hire && !data.rolesNeeded?.trim()) {
      setError(
        "rolesNeeded",
        { type: "required", message: "Tell us which role you are hiring for" },
        { shouldFocus: true },
      );
      return;
    }
    const body = new FormData();
    const talent = data.services.some(isPeopleService);
    body.set(
      "data",
      JSON.stringify({
        ...data,
        consent: true,
        rolesNeeded: talent ? data.rolesNeeded : null,
        headcount: talent ? data.headcount : null,
        requirement: topic ? [topic, data.requirement].filter(Boolean).join(": ") : data.requirement,
        sourcePage: pathname,
      }),
    );
    body.set("website", honeypot.current?.value ?? "");
    body.set("elapsed", String(Math.round(performance.now() - started.current)));
    const token = turnstile.current?.token();
    if (token) body.set("turnstile", token);
    if (file) body.set("attachment", file);

    let result: ApiResult;
    try {
      const res = await fetch("/api/leads", { method: "POST", body });
      result = (await res.json()) as ApiResult;
    } catch {
      result = {
        ok: false,
        code: "NETWORK",
        error: "We could not reach the server. Check your connection and try again.",
      };
    }
    if (result.ok) {
      setSentTo({ name: data.fullName.split(/\s+/)[0] ?? data.fullName, email: data.email });
      return;
    }
    turnstile.current?.reset();
    let focused = false;
    for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
      if (key === "attachment") setFileError(message);
      const name = FIELD_NAMES.find((n) => n === key.split(".")[0]);
      if (name) {
        if (["budgetRange", "startDate", "heardFrom"].includes(name)) setMore(true);
        setError(name, { type: "server", message }, { shouldFocus: !focused });
        focused = true;
      }
    }
    setFailure(result.error);
  }

  if (sentTo) return <Success name={sentTo.name} email={sentTo.email} onDone={onDone} />;

  const messageLabel = hire ? "Anything else about the role?" : "Anything you want to tell us?";

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submit)}
      onFocus={() => void loadValidation().catch(() => undefined)}
      className={cn("relative space-y-5", className)}
      aria-label={topic ? `Enquiry: ${topic}` : "Enquiry"}
    >
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {topic ? (
        <p className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3.5 py-1.5 text-[13px] font-semibold text-brand">
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
          {topic}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required error={errors.fullName?.message}>
          <Input {...register("fullName")} autoComplete="name" required className={control} />
        </Field>
        <Field label="Work email" required error={errors.email?.message}>
          <Input
            {...register("email")}
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            className={control}
          />
        </Field>
        <Field label="Phone" hint={errors.phone ? undefined : "Optional"} error={errors.phone?.message}>
          <Input
            {...register("phone", {
              setValueAs: (v: string) => v.replace(/[^\d +()-]/g, "").slice(0, 24),
            })}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="With country code"
            className={control}
          />
        </Field>
        {mode === "simple" && !fixedService ? (
          <Field label="What do you need?" required error={errors.services?.message}>
            <Select
              className="[&_select]:h-12 [&_select]:rounded-xl [&_select]:bg-surface-2/50 [&_select]:px-4 [&_select]:text-[15px]"
              defaultValue=""
              {...register("services", {
                setValueAs: (v: string | string[]) => (Array.isArray(v) ? v : v ? [v] : []),
              })}
            >
              <option value="" disabled>
                Choose a service
              </option>
              {LEAD_SERVICES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field
            label="Company"
            hint={errors.company ? undefined : "Optional"}
            error={errors.company?.message}
          >
            <Input {...register("company")} autoComplete="organization" className={control} />
          </Field>
        )}
      </div>

      {mode === "full" && !fixedService ? (
        <fieldset>
          <legend className="text-[13px] font-medium">
            What do you need?
            <span className="ml-0.5 text-danger" aria-hidden>
              *
            </span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {LEAD_SERVICES.map((s) => (
              <label
                key={s}
                className="group inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-input bg-surface px-3 py-1.5 text-[13px] font-medium transition-colors select-none hover:border-muted/60 has-checked:border-ink-950 has-checked:bg-ink-950 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring dark:has-checked:border-white dark:has-checked:bg-white dark:has-checked:text-ink-950"
              >
                <input
                  type="checkbox"
                  value={s}
                  className="sr-only"
                  aria-describedby={errors.services ? "lead-services-error" : undefined}
                  {...register("services")}
                />
                <Check className="hidden size-3.5 group-has-checked:block" strokeWidth={3} aria-hidden />
                {s}
              </label>
            ))}
          </div>
          {errors.services ? (
            <p id="lead-services-error" role="alert" className="mt-2 text-xs font-medium text-danger">
              {errors.services.message}
            </p>
          ) : null}
        </fieldset>
      ) : null}

      {hire || (mode === "full" && wantsTalent) ? (
        <div className={cn("grid gap-4", hire ? "sm:grid-cols-[1fr_7rem_10rem]" : "sm:grid-cols-[1fr_8rem]")}>
          <Field
            label={hire ? "Role to hire" : "Role(s) needed"}
            required={hire}
            hint={errors.rolesNeeded ? undefined : "For example: bookkeeper, React developer"}
            error={errors.rolesNeeded?.message}
          >
            <Input {...register("rolesNeeded")} required={hire} className={control} />
          </Field>
          <Field label="How many" error={errors.headcount?.message}>
            <Input
              {...register("headcount")}
              type="number"
              min={1}
              max={500}
              inputMode="numeric"
              className={control}
            />
          </Field>
          {hire ? (
            <Field label="Start by" error={errors.startDate?.message}>
              <Input {...register("startDate")} type="date" className={control} />
            </Field>
          ) : null}
        </div>
      ) : null}

      <Field
        label={messageLabel}
        hint={errors.requirement ? undefined : "Optional"}
        error={errors.requirement?.message}
      >
        <Textarea
          {...register("requirement")}
          rows={mode === "simple" ? 3 : 4}
          maxLength={5000}
          placeholder={
            hire ? "Main tasks, tools, working hours" : "Goals, tools, timing, budget: whatever helps"
          }
          className="rounded-xl bg-surface-2/50 px-4 py-3 text-[15px] focus-visible:bg-surface"
        />
      </Field>

      {mode === "full" ? (
        <div className="rounded-2xl border border-border">
          <button
            type="button"
            aria-expanded={showDetails}
            aria-controls="lead-more"
            onClick={() => setMore((v) => !v)}
            className="flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-left text-sm font-medium hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span>
              Add more detail
              <span className="ml-2 font-normal text-muted">Budget, start date, a file. Optional.</span>
            </span>
            <ChevronDown
              className={cn("size-4 shrink-0 text-muted transition-transform", showDetails && "rotate-180")}
              aria-hidden
            />
          </button>
          <div id="lead-more" hidden={!showDetails} className="space-y-4 border-t border-border p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Budget" error={errors.budgetRange?.message}>
                <Select {...register("budgetRange")} className="[&_select]:h-11 [&_select]:rounded-xl">
                  <option value="">Choose</option>
                  {BUDGETS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Preferred start" error={errors.startDate?.message}>
                <Input {...register("startDate")} type="date" className="h-11 rounded-xl" />
              </Field>
              <Field label="How did you hear about us?" error={errors.heardFrom?.message}>
                <Select {...register("heardFrom")} className="[&_select]:h-11 [&_select]:rounded-xl">
                  <option value="">Choose</option>
                  {HEARD_FROM.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <div>
              <input
                ref={fileInput}
                id="lead-file"
                type="file"
                accept={ACCEPT}
                className="peer sr-only"
                aria-describedby="lead-file-note"
                aria-invalid={fileError ? true : undefined}
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring">
                <label
                  htmlFor="lead-file"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-input px-4 text-[13px] font-medium hover:bg-surface-2"
                >
                  <Paperclip className="size-4 text-muted" aria-hidden />
                  Attach a file
                </label>
                {file ? (
                  <span className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl bg-surface-2 py-1 pr-1 pl-3 text-[13px]">
                    <FileText className="size-4 shrink-0 text-muted" aria-hidden />
                    <span className="truncate">{file.name}</span>
                    <span className="shrink-0 text-muted">{formatBytes(file.size)}</span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${file.name}`}
                      onClick={clearFile}
                    >
                      <X aria-hidden />
                    </Button>
                  </span>
                ) : null}
                <span
                  id="lead-file-note"
                  role={fileError ? "alert" : undefined}
                  className={cn("text-xs", fileError ? "font-medium text-danger" : "text-muted")}
                >
                  {fileError ?? (file ? "" : "PDF, DOCX or image, up to 10 MB.")}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {turnstileSiteKey ? <Turnstile ref={turnstile} siteKey={turnstileSiteKey} nonce={nonce} /> : null}

      {failure ? (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {failure}
        </p>
      ) : null}

      <div className="space-y-3">
        <Button
          type="submit"
          variant="brand"
          size="lg"
          loading={formState.isSubmitting}
          className="h-12 w-full rounded-xl text-[15px]"
        >
          {hire ? "Send hiring request" : "Send enquiry"}
          <ArrowRight aria-hidden />
        </Button>
        <p className="text-center text-xs leading-relaxed text-muted">
          We reply within 24 hours. No obligation, no mailing lists. By sending, you agree we may use these
          details to reply, as set out in our{" "}
          <Link
            href="/privacy"
            target="_blank"
            className="font-medium text-accent underline underline-offset-2"
          >
            privacy policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}

function Success({ name, email, onDone }: { name: string; email: string; onDone?: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const draw = (delay: number, duration: number) =>
    reduced
      ? {}
      : {
          initial: { pathLength: 0 },
          animate: { pathLength: 1 },
          transition: { delay, duration, ease: "easeOut" as const },
        };
  return (
    <LazyMotion features={domAnimation} strict>
      <div className="flex flex-col items-center py-10 text-center" role="status">
        <svg viewBox="0 0 96 96" className="size-24 -rotate-90" fill="none" aria-hidden>
          <circle cx="48" cy="48" r="42" className="stroke-border" strokeWidth="3" />
          <m.circle
            cx="48"
            cy="48"
            r="42"
            className="stroke-brand"
            strokeWidth="3"
            strokeLinecap="round"
            {...draw(0, 0.7)}
          />
          <m.path
            d="M32 50 L44 62 L66 36"
            transform="rotate(90 48 48)"
            className="stroke-foreground"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...draw(0.45, 0.4)}
          />
        </svg>
        <m.div
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.45 }}
        >
          <h2
            ref={heading}
            tabIndex={-1}
            className="mt-7 text-2xl font-semibold tracking-tight break-words outline-none sm:text-3xl"
          >
            Thank you, {name}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-muted">
            We&apos;ll get back to you within 24 hours. Our reply goes to{" "}
            <span className="font-medium wrap-anywhere text-foreground">{email}</span>, so please check that
            inbox.
          </p>
          {onDone ? (
            <Button variant="outline" className="mt-7" onClick={onDone}>
              Close
            </Button>
          ) : (
            <Button asChild variant="outline" className="mt-7">
              <Link href="/how-it-works">See what happens next</Link>
            </Button>
          )}
        </m.div>
      </div>
    </LazyMotion>
  );
}
