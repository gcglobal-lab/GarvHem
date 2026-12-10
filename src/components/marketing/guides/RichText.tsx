import Link from "next/link";
import type { ReactNode } from "react";

const LINK = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

/** Renders [label](/path) as a site link; everything else is plain text. Only internal paths match. */
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [whole, label, href] = m;
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <Link
        key={m.index}
        href={href ?? "/"}
        className="font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
      >
        {label}
      </Link>,
    );
    last = m.index + whole.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
