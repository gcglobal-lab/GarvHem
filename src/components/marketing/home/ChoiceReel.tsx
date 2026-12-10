"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { INK_BLUR, media, type ReelKey } from "@/config/media";
import { cn } from "@/lib/utils";

type Connection = { saveData?: boolean; effectiveType?: string };

const SLIDES: { key: ReelKey; title: string; text: string; href: string; cta: string }[] = [
  {
    key: "interview",
    title: "You choose who joins",
    text: "Nobody starts on your work until you have interviewed them and said yes. Every candidate comes with test results and interview notes.",
    href: "/how-it-works",
    cta: "How we vet",
  },
  {
    key: "visibility",
    title: "Your work, in writing, every day",
    text: "Hours, finished tasks, blockers and the plan for tomorrow reach you every working day. One manager answers for all of it.",
    href: "/dedicated-talent",
    cta: "What is included",
  },
  {
    key: "software",
    title: "Software you own from day one",
    text: "Portals, internal tools and integrations built in two-week cycles. The code, cloud accounts and domain are in your name from the start.",
    href: "/services/custom-software-development",
    cta: "Custom software",
  },
  {
    key: "one-partner",
    title: "Hire, recruit or build. One partner.",
    text: "Dedicated staff we employ, recruitment onto your own payroll, or software we build for you, under one agreement and one contact.",
    href: "/services",
    cta: "All services",
  },
  {
    key: "scale",
    title: "Grow at your own pace",
    text: "Start with one person. Add people, move between full and part time, or reduce with notice, month to month.",
    href: "/pricing",
    cta: "Pricing models",
  },
  {
    key: "savings",
    title: "Three to four for the cost of one",
    text: "One fully loaded local salary covers an estimated three to four dedicated professionals, with HR, payroll and equipment included.",
    href: "/pricing#rates",
    cta: "See the estimates",
  },
];

/** How long a slide stays before the next one, in ms. Kept in step with the progress bar. */
const DWELL = 6000;

/**
 * "Why teams choose GARVHEM": wide cards that scroll sideways, each over a short muted loop. Only the card in
 * view loads and plays its video. Auto-advance pauses on keyboard focus, when off screen, and is
 * off for reduced motion.
 */
export function ChoiceReel() {
  const track = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [inView, setInView] = useState(false);
  const [focused, setFocused] = useState(false);
  const [motion, setMotion] = useState(false);
  const [videoOk, setVideoOk] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const slow = Boolean(connection?.saveData) || /2g|3g/.test(connection?.effectiveType ?? "");
    const update = () => {
      setMotion(!reduced.matches);
      setVideoOk(!reduced.matches && !slow);
    };
    update();
    reduced.addEventListener("change", update);
    return () => reduced.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.2,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The card nearest the middle of the track is the active one, however the visitor scrolled there.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const mid = el.scrollLeft + el.clientWidth / 2;
        let best = 0;
        let bestGap = Infinity;
        cards.current.forEach((card, i) => {
          if (!card) return;
          const gap = Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid);
          if (gap < bestGap) {
            bestGap = gap;
            best = i;
          }
        });
        setActive(best);
        setSeen((s) => (s.has(best) ? s : new Set(s).add(best)));
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const el = track.current;
      const n = SLIDES.length;
      const index = ((i % n) + n) % n;
      const card = cards.current[index];
      if (!el || !card) return;
      el.scrollTo({
        left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2,
        behavior: motion ? "smooth" : "auto",
      });
    },
    [motion],
  );

  const paused = focused || !inView;
  const auto = motion;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Why teams choose GARVHEM"
      className="relative"
      // Keyboard focus pauses the slideshow; a mouse click on the arrows or dots does not.
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <div
        ref={track}
        className="no-scrollbar relative flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-[calc((100%-var(--card))/2)] [--card:calc(100%-2.5rem)] sm:gap-6 sm:[--card:calc(100%-4rem)] lg:[--card:min(80rem,calc(100%-10rem))]"
      >
        {SLIDES.map((s, i) => (
          <div
            key={s.key}
            ref={(el) => {
              cards.current[i] = el;
            }}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${SLIDES.length}: ${s.title}`}
            className="dark relative h-[34rem] w-(--card) shrink-0 snap-center overflow-hidden rounded-[1.75rem] bg-ink-950 text-white sm:h-[36rem] lg:h-[min(44rem,calc(100svh-9rem))] lg:min-h-[32rem] lg:rounded-[2rem]"
          >
            <ReelMedia
              slide={s.key}
              active={i === active}
              load={videoOk && (seen.has(i) || i === (active + 1) % SLIDES.length)}
              play={videoOk && inView && i === active}
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-linear-to-b from-ink-950/80 via-ink-950/30 to-ink-950/70 lg:bg-linear-to-r lg:from-ink-950/90 lg:via-ink-950/45 lg:to-ink-950/5"
            />
            <div className="relative flex h-full max-w-xl flex-col p-7 sm:p-10 lg:p-14">
              <p className="text-sm font-medium tracking-[0.18em] text-white/60 tabular-nums">
                <span className="text-brand">{String(i + 1).padStart(2, "0")}</span> /{" "}
                {String(SLIDES.length).padStart(2, "0")}
              </p>
              <h3 className="mt-4 font-display text-[clamp(1.7rem,3vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">
                {s.title}
              </h3>
              <p className="mt-4 text-[17px] leading-relaxed text-white/80 sm:text-lg">{s.text}</p>
              <Link
                href={s.href}
                tabIndex={i === active ? 0 : -1}
                className="group mt-7 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-medium backdrop-blur-sm transition-colors hover:border-white/50 hover:bg-white/20"
              >
                {s.cta}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center sm:bottom-8">
        <div className="pointer-events-auto flex items-center rounded-full bg-white/92 px-3 py-3 text-ink-950 shadow-lift backdrop-blur-md">
          <ol className="flex items-center gap-1.5">
            {SLIDES.map((s, i) => (
              <li key={s.key} className="flex">
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Show slide ${i + 1}: ${s.title}`}
                  aria-current={i === active ? "true" : undefined}
                  className={cn(
                    "relative h-2 overflow-hidden rounded-full transition-[width,background-color] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-950",
                    i === active ? "w-10 bg-ink-950/20" : "w-2 bg-ink-950/30 hover:bg-ink-950/55",
                  )}
                >
                  {i === active ? (
                    <span
                      key={`${active}-${auto}`}
                      aria-hidden
                      className="absolute inset-0 origin-left rounded-full bg-ink-950"
                      style={
                        auto
                          ? {
                              animation: `reel-progress ${DWELL}ms linear both`,
                              animationPlayState: paused ? "paused" : "running",
                            }
                          : undefined
                      }
                      onAnimationEnd={() => goTo(active + 1)}
                    />
                  ) : null}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/** Poster always; the video is mounted once its card has been shown, and plays only while it is in view. */
function ReelMedia({
  slide,
  active,
  load,
  play,
}: {
  slide: ReelKey;
  active: boolean;
  load: boolean;
  play: boolean;
}) {
  const { video, poster } = media.reel[slide];
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (play) void el.play().catch(() => setFailed(true));
    else el.pause();
  }, [play, load]);

  // Each time a card comes back into focus its clip starts from the top, so the full shot plays.
  useEffect(() => {
    const el = ref.current;
    if (el && active) el.currentTime = 0;
  }, [active]);

  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 transition-transform duration-[1.2s] ease-out will-change-transform",
        active ? "scale-100" : "scale-105",
      )}
    >
      <Image
        src={poster}
        alt=""
        fill
        sizes="(min-width: 1024px) 80rem, 100vw"
        placeholder="blur"
        blurDataURL={INK_BLUR}
        className="object-cover"
      />
      {load && video && !failed ? (
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload="auto"
          poster={poster}
          tabIndex={-1}
          onPlaying={() => setReady(true)}
          onError={() => setFailed(true)}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-300",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          <source src={video} type="video/mp4" />
        </video>
      ) : null}
    </div>
  );
}
