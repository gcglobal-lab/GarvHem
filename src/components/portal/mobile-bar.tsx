"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isActivePath, navFor } from "./nav";
import { usePortal } from "./providers";

/** Phone navigation: the main places, one tap away. */
export function MobileBar() {
  const pathname = usePathname();
  const { permissions, workspaceId } = usePortal();
  const items = navFor(new Set(permissions), workspaceId)
    .flatMap((s) => s.items)
    .slice(0, 4);
  if (!items.length) return null;
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[68px] border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {items.map((i) => {
        const active = isActivePath(pathname, i);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium",
              active ? "text-foreground" : "text-muted",
            )}
          >
            <i.icon className={cn("size-5", active && "text-brand dark:text-brand-strong")} aria-hidden />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
