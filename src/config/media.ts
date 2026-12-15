/**
 * Single source of truth for every picture and video on the site.
 * Replace a file in public/media (same name), or point a path here at a new one.
 * `null` means "use the generated visual": the site never shows a broken image.
 * See public/media/README.md for sizes and formats.
 */
export type ImageAsset = { src: string; width: number; height: number; alt: string; blur?: string };
export type LocalVideo = { kind: "file"; mp4: string; webm: string | null };
export type EmbedVideo = { kind: "embed"; /** Any YouTube or Vimeo link */ url: string };

/** 8x5 ink-to-blue gradient, used as the blur placeholder for raster images. */
export const INK_BLUR =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjUiPjxsaW5lYXJHcmFkaWVudCBpZD0iYSIgeDI9IjEiIHkyPSIxIj48c3RvcCBzdG9wLWNvbG9yPSIjMDUwODBmIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTIyMzU0Ii8+PC9saW5lYXJHcmFkaWVudD48cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI1IiBmaWxsPSJ1cmwoI2EpIi8+PC9zdmc+";

export const media = {
  hero: {
    video: {
      mp4: "/media/videos/hero-loop.mp4",
      webm: "/media/videos/hero-loop.webm",
      /** Names the codec (AV1), so a browser that cannot play it goes straight to the MP4. */
      webmType: 'video/webm; codecs="av01.0.09M.08"',
    } as { mp4: string; webm: string | null; webmType: string } | null,
    poster: "/media/videos/hero-loop-poster.webp" as string | null,
  },
  process: {
    video: { kind: "file", mp4: "/media/videos/process.mp4", webm: "/media/videos/process.webm" } as
      LocalVideo | EmbedVideo | null,
    poster: "/media/videos/process-poster.webp" as string | null,
    durationLabel: "24 seconds",
  },
  /** Left panel of the sign-in page. null = generated brand panel. */
  login: { image: null as ImageAsset | null },
  founder: { photo: null as ImageAsset | null },
  /** Optional photo per service slug. null = the drawn product visual. */
  services: {
    "custom-software-development": null,
    recruitment: null,
    "web-development": null,
    "accounting-bookkeeping": null,
    "cloud-services": null,
    "it-support": null,
    "it-consulting": null,
    "dedicated-offshore-talent": null,
    "custom-requirements": null,
  } as Record<string, ImageAsset | null>,
  /** Photos on the Hire, Recruit and Build cards (Home, Hire talent). */
  ways: {
    hire: {
      src: "/media/services/ways/hire.webp",
      width: 1200,
      height: 800,
      alt: "Professional with headphones working on a laptop in a bright office",
    },
    recruit: {
      src: "/media/services/ways/recruit.webp",
      width: 1200,
      height: 800,
      alt: "Two men talking across a table during an interview",
    },
    build: {
      src: "/media/services/ways/build.webp",
      width: 1200,
      height: 800,
      alt: "Two developers discussing code on a monitor",
    },
  } satisfies Record<"hire" | "recruit" | "build", ImageAsset>,
  /** Photo on each service card of the home page (3:2; the flagship 16:9). null = icon-only card. */
  serviceCards: {
    "dedicated-offshore-talent": {
      src: "/media/services/cards/dedicated-offshore-talent.webp",
      width: 1800,
      height: 1012,
      alt: "Three colleagues reviewing work together at a laptop in an office",
    },
    "custom-software-development": {
      src: "/media/services/cards/software-developer.webp",
      width: 1800,
      height: 1200,
      alt: "Developer working on code on a large monitor at a tidy desk",
    },
    recruitment: {
      src: "/media/services/cards/recruitment.webp",
      width: 1200,
      height: 800,
      alt: "Candidate shaking hands with a recruiter after an interview",
    },
    "web-development": {
      src: "/media/services/cards/web-development.webp",
      width: 1200,
      height: 800,
      alt: "Website wireframes sketched in a notebook",
    },
    "accounting-bookkeeping": {
      src: "/media/services/cards/accounting-bookkeeping.webp",
      width: 1200,
      height: 800,
      alt: "Accountant checking figures with a calculator beside a laptop",
    },
    "cloud-services": {
      src: "/media/services/cards/cloud-services.webp",
      width: 1200,
      height: 800,
      alt: "Rows of server racks in a data centre",
    },
    "it-support": {
      src: "/media/services/cards/it-support.webp",
      width: 1200,
      height: 800,
      alt: "Support specialist with a headset helping a user at a computer",
    },
    "it-consulting": {
      src: "/media/services/cards/it-consulting.webp",
      width: 1200,
      height: 800,
      alt: "Team planning a technology strategy at a whiteboard",
    },
  } as Record<string, ImageAsset | null>,
  /**
   * Short loops behind the "Why teams choose GARVHEM" cards on the home page (1600x900, 6.5 s seamless loop, no audio).
   * video null = the poster only.
   */
  reel: {
    interview: {
      video: "/media/videos/reel/interview.mp4",
      poster: "/media/videos/reel/interview-poster.webp",
    },
    visibility: {
      video: "/media/videos/reel/visibility.mp4",
      poster: "/media/videos/reel/visibility-poster.webp",
    },
    software: { video: "/media/videos/reel/software.mp4", poster: "/media/videos/reel/software-poster.webp" },
    "one-partner": {
      video: "/media/videos/reel/one-partner.mp4",
      poster: "/media/videos/reel/one-partner-poster.webp",
    },
    scale: { video: "/media/videos/reel/scale.mp4", poster: "/media/videos/reel/scale-poster.webp" },
    savings: { video: "/media/videos/reel/savings.mp4", poster: "/media/videos/reel/savings-poster.webp" },
  } as Record<ReelKey, { video: string | null; poster: string }>,
  /** Custom social share image (1200x630). null = generated by src/app/opengraph-image.tsx. */
  og: null as string | null,
} as const;

export type ReelKey = "interview" | "visibility" | "software" | "one-partner" | "scale" | "savings";

/** Turns a YouTube or Vimeo link into a privacy-friendly player address. Null when it is neither. */
export function embedUrl(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  const clean = (id: string | null | undefined) => (id && /^[\w-]{5,20}$/.test(id) ? id : null);
  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = clean(
      host === "youtu.be"
        ? u.pathname.slice(1)
        : (u.searchParams.get("v") ?? u.pathname.split("/").filter(Boolean)[1]),
    );
    return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = clean(u.pathname.split("/").filter(Boolean).at(-1));
    return id ? `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1` : null;
  }
  return null;
}
