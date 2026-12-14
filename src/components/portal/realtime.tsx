"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, refreshSession } from "@/lib/client-api";
import type { StreamEvent } from "@/server/realtime";

export type RealtimeStatus = "connecting" | "live" | "offline";
type Listener = (event: StreamEvent) => void;
type Position = { delivered: number; read: number };

type RealtimeValue = {
  status: RealtimeStatus;
  subscribe: (listener: Listener) => () => void;
  /** Tells the server how far this person has received and read a conversation. Batched. */
  acknowledge: (workspaceId: string, position: Partial<Position>) => void;
};

const RealtimeContext = createContext<RealtimeValue | null>(null);

export function useRealtime(): RealtimeValue {
  const value = useContext(RealtimeContext);
  if (!value) throw new Error("useRealtime must be used inside the portal");
  return value;
}

function parse(data: unknown): StreamEvent | null {
  if (typeof data !== "string") return null;
  try {
    const event = JSON.parse(data) as unknown;
    return event && typeof event === "object" && "t" in event ? (event as StreamEvent) : null;
  } catch {
    return null;
  }
}

const ACK_DELAY_MS = 250;
/** In fallback mode resyncs come every few seconds; badges and the bell can wait longer. */
const BADGE_RESYNC_MS = 15_000;

/**
 * One Server-Sent Events stream per tab (/api/portal/stream). New messages show up and tick in well under
 * a second; when the stream is down, `status` says so and pages fall back to polling.
 *
 * Admins never send receipts: they look in silently.
 */
export function RealtimeProvider({ silent, children }: { silent: boolean; children: ReactNode }) {
  const client = useQueryClient();
  const [status, setStatus] = useState<RealtimeStatus>("connecting");
  const listeners = useRef(new Set<Listener>());
  const pending = useRef(new Map<string, Position>());
  const acked = useRef(new Map<string, Position>());
  const newest = useRef(new Map<string, number>());
  const firstReady = useRef(true);
  const lastBadgeResync = useRef(0);
  const flushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(async () => {
    flushTimer.current = undefined;
    const batch = [...pending.current];
    pending.current.clear();
    await Promise.all(
      batch.map(async ([workspaceId, position]) => {
        const before = acked.current.get(workspaceId) ?? { delivered: 0, read: 0 };
        acked.current.set(workspaceId, {
          delivered: Math.max(before.delivered, position.delivered),
          read: Math.max(before.read, position.read),
        });
        try {
          await api(`/api/portal/workspaces/${workspaceId}/receipts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(position.read ? position : { delivered: position.delivered }),
          });
          if (position.read > before.read) void client.invalidateQueries({ queryKey: ["counts"] });
        } catch {
          acked.current.set(workspaceId, before); // try again with the next event
        }
      }),
    );
  }, [client]);

  const acknowledge = useCallback(
    (workspaceId: string, position: Partial<Position>) => {
      if (silent) return;
      const read = position.read ?? 0;
      const delivered = Math.max(position.delivered ?? 0, read);
      const done = acked.current.get(workspaceId) ?? { delivered: 0, read: 0 };
      const queued = pending.current.get(workspaceId) ?? { delivered: 0, read: 0 };
      const next = { delivered: Math.max(queued.delivered, delivered), read: Math.max(queued.read, read) };
      if (next.delivered <= done.delivered && next.read <= done.read) return;
      pending.current.set(workspaceId, next);
      flushTimer.current ??= setTimeout(() => void flush(), ACK_DELAY_MS);
    },
    [silent, flush],
  );

  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  /** What every page needs to hear about: badges, the bell, "delivered" receipts. */
  const handle = useCallback(
    (event: StreamEvent) => {
      const counts = () => void client.invalidateQueries({ queryKey: ["counts"] });
      switch (event.t) {
        case "ready": {
          // After a reconnect, a newer message means one was missed while the stream was down.
          const missed = event.ws.some(({ w, s }) => s > (newest.current.get(w) ?? 0));
          for (const { w, s } of event.ws) {
            newest.current.set(w, Math.max(s, newest.current.get(w) ?? 0));
            acknowledge(w, { delivered: s });
          }
          if (missed && !firstReady.current) counts();
          firstReady.current = false;
          break;
        }
        case "msg":
          newest.current.set(event.w, Math.max(event.s, newest.current.get(event.w) ?? 0));
          if (!event.mine) acknowledge(event.w, { delivered: event.s });
          if (!silent) counts();
          break;
        case "rcpt":
          if (event.mine) counts(); // read in another tab
          break;
        case "ntf":
          void client.invalidateQueries({ queryKey: ["notifications"] });
          counts();
          break;
        case "resync":
          if (Date.now() - lastBadgeResync.current < BADGE_RESYNC_MS) break;
          lastBadgeResync.current = Date.now();
          void client.invalidateQueries({ queryKey: ["notifications"] });
          if (!silent) counts();
          break;
        case "typ":
          break;
      }
    },
    [client, acknowledge, silent],
  );
  const handleRef = useRef(handle);
  useEffect(() => {
    handleRef.current = handle;
  }, [handle]);

  useEffect(() => {
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      const es = new EventSource("/api/portal/stream");
      source = es;
      es.onopen = () => {
        failures = 0;
        setStatus("live");
      };
      es.onmessage = (message: MessageEvent<unknown>) => {
        const event = parse(message.data);
        if (!event) return;
        handleRef.current(event);
        for (const listener of listeners.current) listener(event);
      };
      es.onerror = () => {
        // While CONNECTING the browser reconnects by itself (the server ends each stream after a minute).
        if (es.readyState !== EventSource.CLOSED) {
          setStatus("connecting");
          return;
        }
        es.close();
        source = null;
        setStatus("offline");
        failures += 1;
        const wait = Math.min(30_000, 1_000 * 2 ** Math.min(failures, 5)) * (0.5 + Math.random());
        retry = setTimeout(() => {
          // Refused streams usually mean an expired access token, so renew it before trying again.
          void refreshSession().finally(connect);
        }, wait);
      };
    };

    const reconnectNow = () => {
      if (source || stopped) return;
      clearTimeout(retry);
      connect();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") reconnectNow();
    };

    connect();
    window.addEventListener("online", reconnectNow);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(retry);
      source?.close();
      window.removeEventListener("online", reconnectNow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(
    () => () => {
      if (flushTimer.current) clearTimeout(flushTimer.current);
    },
    [],
  );

  const value = useMemo(() => ({ status, subscribe, acknowledge }), [status, subscribe, acknowledge]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}
