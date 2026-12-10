export const mainNav = [
  { href: "/hire", label: "Hire talent" },
  { href: "/pricing", label: "Pricing" },
  { href: "/how-it-works", label: "How it works" },
  /** Desktop bar from xl only: at lg the bar has no room for it. Always in the mobile menu. */
  { href: "/guides", label: "Guides", wideOnly: true },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const companyNav = [
  { href: "/about", label: "About GARVHEM" },
  { href: "/dedicated-talent", label: "Dedicated Talent" },
  { href: "/hire", label: "Hire talent" },
  { href: "/pricing", label: "Pricing" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/industries", label: "Industries" },
  { href: "/guides", label: "Guides" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
] as const;

export const legalNav = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const;

export const LOGIN_HREF = "/login";
/** Shown on /privacy and /terms. Update when the text changes. */
export const LEGAL_LAST_UPDATED = "2026-11-25";
