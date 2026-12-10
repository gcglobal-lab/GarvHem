/** Static brand facts. Editable contact details live in Settings > Company (database). */
export const site = {
  name: "GARVHEM",
  founder: "Hemant Singh",
  tagline: "Expert remote teams, built around your business.",
  description:
    "GARVHEM builds dedicated offshore teams, recruits skilled professionals and builds custom software, with web development, accounting, cloud and IT support for growing companies.",
  locale: "en_US",
} as const;

export const siteUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
