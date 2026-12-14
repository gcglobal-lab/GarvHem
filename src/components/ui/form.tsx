"use client";

import { Check, ChevronDown } from "lucide-react";
import { Checkbox as CheckboxPrimitive, Switch as SwitchPrimitive } from "radix-ui";
import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

const FieldContext = createContext<{ id: string; describedBy?: string; invalid: boolean } | null>(null);

export const controlClass =
  "w-full rounded-xl border border-input bg-surface px-3.5 text-sm text-foreground shadow-[inset_0_1px_1px_rgb(0_0_0/0.02)] transition-[border-color,box-shadow] placeholder:text-muted/80 hover:border-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-danger/15";

/** Label + control + hint/error, wired for screen readers. Controls inside pick the ids up by themselves. */
export function Field({
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <FieldContext.Provider
      value={{ id, describedBy: error || hint ? noteId : undefined, invalid: Boolean(error) }}
    >
      <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
        <label htmlFor={id} className="text-[13px] font-medium text-foreground">
          {label}
          {required ? (
            <span className="ml-0.5 text-danger" aria-hidden>
              *
            </span>
          ) : null}
        </label>
        {children}
        {error ? (
          <p id={noteId} className="text-xs font-medium text-danger" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p id={noteId} className="text-xs text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}

function useField() {
  const f = useContext(FieldContext);
  return f ? { id: f.id, "aria-describedby": f.describedBy, "aria-invalid": f.invalid || undefined } : {};
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...useField()} className={cn(controlClass, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...useField()}
      className={cn(controlClass, "min-h-24 py-2.5 leading-relaxed", className)}
      {...props}
    />
  );
}

/** Text input that offers earlier values in a list. Anything else can still be typed. */
export function SuggestInput({
  suggestions,
  onFocus,
  onBlur,
  onInput,
  onKeyDown,
  ...props
}: ComponentProps<"input"> & { suggestions: readonly string[] }) {
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const q = query.trim().toLowerCase();
  const items = suggestions.filter((s) => s.toLowerCase().includes(q) && s.toLowerCase() !== q).slice(0, 8);
  const shown = open && items.length > 0;

  function pick(value: string) {
    const input = box.current?.querySelector("input");
    if (!input) return;
    // The native setter plus an input event reaches React and react-hook-form alike.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    setOpen(false);
    setActive(-1);
  }
  function keys(e: KeyboardEvent<HTMLInputElement>) {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    const chosen = items[active];
    if (step && items.length) {
      e.preventDefault();
      setOpen(true);
      setActive((n) => (n + step + items.length) % items.length);
    } else if (e.key === "Enter" && shown && chosen !== undefined) {
      e.preventDefault();
      pick(chosen);
    } else if (e.key === "Escape" && shown) {
      setOpen(false);
    } else onKeyDown?.(e);
  }

  return (
    <div ref={box} className="relative">
      <Input
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={shown}
        aria-controls={listId}
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        {...props}
        onFocus={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setOpen(false);
          setActive(-1);
          onBlur?.(e);
        }}
        onInput={(e) => {
          setQuery(e.currentTarget.value);
          setOpen(true);
          setActive(-1);
          onInput?.(e);
        }}
        onKeyDown={keys}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!shown}
        className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-56 scrollbar-thin overflow-y-auto rounded-[0.875rem] border border-border bg-surface p-1.5 text-sm shadow-lift"
      >
        {items.map((s, i) => (
          <li
            key={s}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            // keeps focus in the input, so the list is still there for the click
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pick(s)}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-2 hover:bg-surface-2",
              i === active && "bg-surface-2 ring-[1.5px] ring-ring ring-inset",
            )}
          >
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A real select, best on phones and in plain GET filter forms. Its list is styled in globals.css. */
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select {...useField()} className={cn(controlClass, "h-10 appearance-none truncate pr-9")} {...props}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}

export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "grid size-[18px] shrink-0 place-items-center rounded-[6px] border border-input bg-surface transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <Check className="size-3.5" strokeWidth={3} aria-hidden />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export function CheckboxField({
  label,
  hint,
  className,
  ...props
}: ComponentProps<typeof CheckboxPrimitive.Root> & { label: ReactNode; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <Checkbox id={id} className="mt-0.5" {...props} />
      <label htmlFor={id} className="text-sm leading-snug">
        {label}
        {hint ? <span className="mt-0.5 block text-xs text-muted">{hint}</span> : null}
      </label>
    </div>
  );
}

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full bg-input transition-colors disabled:opacity-60 data-[state=checked]:bg-success",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </SwitchPrimitive.Root>
  );
}

export function SwitchField({
  label,
  hint,
  ...props
}: ComponentProps<typeof SwitchPrimitive.Root> & { label: ReactNode; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {hint ? <span className="mt-0.5 block text-xs font-normal text-muted">{hint}</span> : null}
      </label>
      <Switch id={id} {...props} />
    </div>
  );
}
