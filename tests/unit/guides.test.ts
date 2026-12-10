import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { guides, plainText, readingMinutes } from "@/config/guides";
import { roleCategories } from "@/config/roles";
import { services } from "@/config/services";

const marketing = path.join(process.cwd(), "src/app/(marketing)");
const staticPages = new Set(
  fs
    .readdirSync(marketing, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(marketing, d.name, "page.tsx")))
    .map((d) => `/${d.name}`),
);
const known = new Set([
  "/",
  ...staticPages,
  ...services.map((s) => `/services/${s.slug}`),
  ...roleCategories.map((c) => `/hire/${c.id}`),
  ...guides.map((g) => `/guides/${g.slug}`),
]);

const texts = (g: (typeof guides)[number]) => [
  ...g.blocks.flatMap((b) => {
    if (b.type === "ul" || b.type === "ol") return b.items;
    if (b.type === "table") return [...b.head, ...b.rows.flat()];
    return [b.text];
  }),
  ...g.faqs.flatMap((f) => [f.question, f.answer]),
];

describe("guides", () => {
  it("have unique slugs and sensible meta lengths", () => {
    expect(new Set(guides.map((g) => g.slug)).size).toBe(guides.length);
    for (const g of guides) {
      expect(g.metaTitle.length, g.slug).toBeLessThanOrEqual(60);
      expect(g.description.length, g.slug).toBeLessThanOrEqual(160);
      expect(readingMinutes(g)).toBeGreaterThan(0);
    }
  });

  it("only link to pages that exist", () => {
    for (const g of guides) {
      for (const t of texts(g)) {
        for (const [, , href] of t.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
          expect(known, `${g.slug}: ${href}`).toContain((href ?? "").split("#")[0]);
        }
      }
    }
  });

  it("follow the copy rules", () => {
    for (const g of guides) {
      for (const t of [g.title, g.description, ...texts(g)]) {
        expect(t, g.slug).not.toMatch(/—/);
      }
      for (const f of g.faqs) expect(plainText(f.answer)).not.toMatch(/\]\(/);
    }
  });
});
