"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Box = { left: number; top: number; width: number; height: number };
type Ctx = { register: (key: string, el: HTMLElement | null) => void; point: (key: string | null) => void };

const LiquidContext = createContext<Ctx | null>(null);

function matches(key: string, path: string) {
  return path === key || path.startsWith(`${key}/`);
}

/**
 * A highlight that flows between links: a crisp pill on a quick spring and a soft "trail" on a looser one,
 * so it stretches as it moves and settles like liquid. Rests on the current page's link.
 *
 * The wrapper is deliberately not positioned: the Services panel is placed against the header, so the
 * pills are measured against the header too.
 */
export function LiquidNav({
  children,
  activeKey,
  className,
}: {
  children: ReactNode;
  activeKey: string;
  className?: string;
}) {
  const items = useRef(new Map<string, HTMLElement>());
  const root = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [tick, setTick] = useState(0);
  const reduced = useReducedMotion();

  const register = useCallback((key: string, el: HTMLElement | null) => {
    if (el) items.current.set(key, el);
    else items.current.delete(key);
  }, []);

  useLayoutEffect(() => {
    const target = hovered ?? [...items.current.keys()].find((k) => matches(k, activeKey));
    const el = target ? items.current.get(target) : undefined;
    const header = root.current?.closest("header");
    if (!el || !header) {
      setBox(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const h = header.getBoundingClientRect();
    setBox({ left: r.left - h.left, top: r.top - h.top, width: r.width, height: r.height });
  }, [hovered, activeKey, tick]);

  // The header changes size when it turns into the floating bar: measure again.
  useEffect(() => {
    const header = root.current?.closest("header");
    if (!header) return;
    const ro = new ResizeObserver(() => setTick((t) => t + 1));
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  const spring = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 520, damping: 34, mass: 0.7 };
  const trail = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 170, damping: 20, mass: 0.9 };
  const shown = box !== null;
  const at = box ?? { left: 0, top: 0, width: 0, height: 0 };

  return (
    <LiquidContext.Provider value={{ register, point: setHovered }}>
      <div ref={root} className={className} onPointerLeave={() => setHovered(null)}>
        {children}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute z-0 rounded-full bg-brand/25 blur-md"
          initial={false}
          animate={{ ...at, opacity: shown ? (hovered ? 0.9 : 0) : 0 }}
          transition={trail}
        />
        <motion.span
          aria-hidden
          className="pointer-events-none absolute z-0 rounded-full bg-foreground/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] ring-1 ring-foreground/10"
          initial={false}
          animate={{ ...at, opacity: shown ? 1 : 0 }}
          transition={spring}
        />
      </div>
    </LiquidContext.Provider>
  );
}

export function LiquidItem({
  itemKey,
  className,
  children,
}: {
  itemKey: string;
  className?: string;
  children: ReactNode;
}) {
  const ctx = useContext(LiquidContext);
  if (!ctx) throw new Error("LiquidItem must be inside LiquidNav");
  const { register, point } = ctx;
  return (
    <div
      className={className}
      ref={(el) => {
        register(itemKey, el);
        return () => register(itemKey, null);
      }}
      onPointerEnter={(e) => e.pointerType === "mouse" && point(itemKey)}
      onFocus={() => point(itemKey)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) point(null);
      }}
    >
      {children}
    </div>
  );
}
