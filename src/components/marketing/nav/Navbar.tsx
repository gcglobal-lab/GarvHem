"use client";

import { ArrowRight, Menu } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { LOGIN_HREF, mainNav } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { QuoteLink } from "../quote/QuoteLink";
import { useReturnFocus } from "../use-return-focus";
import { LiquidNav, LiquidItem } from "./LiquidNav";
import { MegaMenu } from "./MegaMenu";
import type { MenuService } from "./types";

// Loaded on the first tap (and warmed up on touch), so phones do not pay for it up front.
const loadMobileMenu = () => import("./MobileMenu").then((m) => m.MobileMenu);
const MobileMenu = dynamic(loadMobileMenu, { ssr: false });

/** Theme-aware: white on the dark (top) bar, ink on the bright (scrolled) bar. */
export const navLinkClass =
  "relative z-10 rounded-full px-3.5 py-2 text-sm font-medium text-foreground/75 transition-colors duration-200 hover:text-foreground aria-[current=page]:text-foreground";

export function Navbar({ services }: { services: MenuService[] }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileLoaded, setMobileLoaded] = useState(false);
  const { remember, restore } = useReturnFocus();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed z-40 transition-[top,left,right,border-radius,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
        scrolled
          ? // Scrolled: a bright floating glass bar.
            "inset-x-3 top-3 rounded-2xl border border-black/8 bg-white/80 text-foreground shadow-[0_10px_40px_-12px_rgb(5_8_15/0.25)] backdrop-blur-xl backdrop-saturate-150 sm:inset-x-5 lg:inset-x-8"
          : // Top of the page: dark, full width, over the hero.
            "dark inset-x-0 top-0 border-b border-white/8 bg-ink-950/92 text-foreground backdrop-blur-md",
      )}
    >
      <nav
        aria-label="Main"
        className={cn(
          "grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 px-5 transition-[height] duration-500 sm:px-8 lg:grid-cols-[1fr_auto_1fr]",
          scrolled ? "h-15" : "h-18",
        )}
      >
        <Link href="/" className="justify-self-start rounded-lg" aria-label="GARVHEM home">
          <Logo
            tone={scrolled ? "ink" : "chrome"}
            className="gap-2.5"
            markClassName={cn("transition-[height] duration-500", scrolled ? "h-7 sm:h-8" : "h-8 sm:h-9")}
            wordClassName="h-3 sm:h-3.5"
          />
        </Link>

        <LiquidNav className="hidden items-center lg:flex" activeKey={pathname}>
          <LiquidItem itemKey="/services">
            <MegaMenu services={services} />
          </LiquidItem>
          {mainNav.map((item) => (
            <LiquidItem
              key={item.href}
              itemKey={item.href}
              className={"wideOnly" in item ? "hidden xl:block" : undefined}
            >
              <Link
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={navLinkClass}
              >
                {item.label}
              </Link>
            </LiquidItem>
          ))}
        </LiquidNav>

        <div className="flex items-center gap-2 justify-self-end sm:gap-3">
          <Link
            href={LOGIN_HREF}
            prefetch={false}
            className={cn(navLinkClass, "hidden hover:bg-foreground/8 xl:block")}
          >
            Login
          </Link>
          <Button asChild variant="brand" className="hidden lg:inline-flex">
            <QuoteLink>Get a Free Consultation</QuoteLink>
          </Button>
          <Button asChild variant="brand" size="sm" className="hidden h-9 min-[400px]:inline-flex lg:hidden">
            <QuoteLink>
              Get a quote
              <ArrowRight aria-hidden />
            </QuoteLink>
          </Button>
          <Button
            variant={scrolled ? "outline" : "glass"}
            size="icon"
            className="lg:hidden"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            onPointerEnter={() => void loadMobileMenu()}
            onFocus={() => void loadMobileMenu()}
            onClick={(e) => {
              e.currentTarget.focus();
              remember();
              setMobileLoaded(true);
              setMobileOpen(true);
            }}
          >
            <Menu aria-hidden />
          </Button>
        </div>
        {mobileLoaded ? (
          <MobileMenu
            services={services}
            open={mobileOpen}
            onOpenChange={(next) => {
              setMobileOpen(next);
              if (!next) restore();
            }}
          />
        ) : null}
      </nav>
    </header>
  );
}
