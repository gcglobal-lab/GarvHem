import type { MetadataRoute } from "next";
import { guides } from "@/config/guides";
import { LEGAL_LAST_UPDATED } from "@/config/navigation";
import { roleCategories } from "@/config/roles";
import { services } from "@/config/services";
import { siteUrl } from "@/config/site";

const PAGES: [path: string, priority: number][] = [
  ["/", 1],
  ["/services", 0.9],
  ["/dedicated-talent", 0.9],
  ["/hire", 0.9],
  ["/pricing", 0.9],
  ["/how-it-works", 0.8],
  ["/industries", 0.7],
  ["/guides", 0.7],
  ["/about", 0.6],
  ["/contact", 0.8],
  ["/careers", 0.5],
  ["/privacy", 0.2],
  ["/terms", 0.2],
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const pages: [path: string, priority: number, lastModified?: string][] = [
    ...PAGES,
    ...services.map((s): [string, number] => [`/services/${s.slug}`, 0.8]),
    ...roleCategories.map((c): [string, number] => [`/hire/${c.id}`, 0.7]),
    ...guides.map((g): [string, number, string] => [`/guides/${g.slug}`, 0.6, g.updated]),
  ];
  return pages.map(([path, priority, lastModified = LEGAL_LAST_UPDATED]) => ({
    url: `${base}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: "monthly",
    priority,
  }));
}
