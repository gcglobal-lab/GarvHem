"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock3,
  MessagesSquare,
  PencilLine,
  RotateCw,
  SendHorizontal,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { sendWorkspaceMessageAction } from "@/actions/workspaces";
import { usePortal } from "@/components/portal/providers";
import { useRealtime } from "@/components/portal/realtime";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { useAction } from "@/components/ui/use-action";
import { api } from "@/lib/client-api";
import { formatDateTime, formatISODate, formatTime, workDateOf } from "@/lib/time";
import { cn } from "@/lib/utils";
import { typingLabel, type OutgoingStatus, type TickStatus } from "@/server/message-math";
import type { MessageTick, WorkspaceMessageRow } from "@/server/workspace-work";

type Row = WorkspaceMessageRow;
type Side = Row["side"];
type Outgoing = { clientId: string; body: string; createdAt: string; failed: boolean };
type Tick = TickStatus | OutgoingStatus;

const SIDE_LABEL = { CLIENT: "Client", TEAM: "Team", GARVHEM: "Support" } as const;
const PAGE = 50;
const POLL_WHILE_OFFLINE_MS = 10_000;
const TYPING_SHOWN_MS = 5_000;
const TYPING_EVERY_MS = 3_000;

/** Ticks only move forward, so an older answer that arrives late never takes one back. */
const RANK: Record<TickStatus, number> = { sent: 0, delivered: 1, read: 2 };
const later = (a: TickStatus | null, b: TickStatus | null) => (a && b && RANK[a] > RANK[b] ? a : (b ?? a));

function merge(a: Row[], b: Row[]): Row[] {
  const bySeq = new Map(a.map((m) => [m.seq, m]));
  for (const m of b) {
    const known = bySeq.get(m.seq);
    bySeq.set(m.seq, known ? { ...m, status: later(known.status, m.status) } : m);
  }
  return [...bySeq.values()].sort((x, y) => x.seq - y.seq);
}

/** crypto.randomUUID needs https; plain-http previews (a phone on the LAN) get the same format by hand. */
function newClientId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const TICK_LABEL: Record<Tick, string> = {
  sending: "Sending",
  failed: "Not sent",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
};

/** Clock, one tick, two ticks, two blue ticks: as in the messaging apps everyone knows. */
function Ticks({ status }: { status: Tick }) {
  const Icon = { sending: Clock3, failed: AlertCircle, sent: Check, delivered: CheckCheck, read: CheckCheck }[
    status
  ];
  return (
    // An image with a label: a live log would read out every change of a text label.
    <span
      role="img"
      aria-label={TICK_LABEL[status]}
      title={TICK_LABEL[status]}
      className={cn(
        "ml-1 inline-flex translate-y-[3px]",
        status === "read" ? "text-tick-read" : status === "failed" ? "text-brand" : "opacity-65",
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.25} aria-hidden />
    </span>
  );
}

type Item = {
  key: string;
  side: Side;
  who: string;
  realName: string | null;
  mine: boolean;
  body: string;
  createdAt: string;
  tick: Tick | null;
  outgoing?: Outgoing;
};

export function MessagePanel({
  workspaceId,
  initial,
  side,
  placeholder,
  readOnly,
}: {
  workspaceId: string;
  initial: Row[];
  /** How this person's messages are labelled: Client, Team or (for admins) Support. */
  side: Side;
  placeholder: string;
  readOnly: boolean;
}) {
  const { timezone, permissions } = usePortal();
  const silent = permissions.includes("workspaces.manage");
  const { status: connection, subscribe, acknowledge } = useRealtime();
  const client = useQueryClient();
  const url = `/api/portal/workspaces/${workspaceId}/messages`;
  const [text, setText] = useState("");
  const [outbox, setOutbox] = useState<Outgoing[]>([]);
  const [typing, setTyping] = useState<Record<string, number>>({});
  const [older, setOlder] = useState({ loading: false, more: initial.length >= PAGE });
  const list = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const lastTypingSent = useRef(0);

  const key = useMemo(() => ["workspace-messages", workspaceId], [workspaceId]);
  const rows = useCallback(() => client.getQueryData<Row[]>(key) ?? initial, [client, key, initial]);

  // Fetches only what is new. The stream says when; polling takes over only while it is down.
  const { data: messages = initial } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const fresh = await api<Row[]>(`${url}?after=${rows().at(-1)?.seq ?? 0}`);
      return merge(rows(), fresh);
    },
    initialData: initial,
    refetchInterval: connection === "live" ? false : POLL_WHILE_OFFLINE_MS,
  });

  /* ── Live updates ───────────────────────────────────────────────────────── */

  const pullTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pull = useCallback(() => {
    // A burst of messages becomes one request.
    pullTimer.current ??= setTimeout(() => {
      pullTimer.current = undefined;
      void client.invalidateQueries({ queryKey: key, exact: true });
    }, 40);
  }, [client, key]);

  const ticksTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ticksFrom = useRef<number | null>(null);
  /** The furthest receipt heard, for a message whose send is confirmed only after it. */
  const lastReceipt = useRef(0);
  const refreshTicks = useCallback(
    (upTo: number) => {
      const waiting = rows().filter((m) => m.mine && m.status !== "read" && m.seq <= upTo);
      const first = waiting[0];
      if (!first) return;
      ticksFrom.current = Math.min(ticksFrom.current ?? first.seq - 1, first.seq - 1);
      ticksTimer.current ??= setTimeout(() => {
        ticksTimer.current = undefined;
        const after = ticksFrom.current ?? 0;
        ticksFrom.current = null;
        api<MessageTick[]>(`${url}?ticks=${after}`).then(
          (ticks) => {
            const fresh = new Map(ticks.map((t) => [t.seq, t.status]));
            client.setQueryData<Row[]>(key, (old = []) =>
              old.map((m) =>
                fresh.has(m.seq) ? { ...m, status: later(m.status, fresh.get(m.seq) ?? null) } : m,
              ),
            );
          },
          () => undefined,
        );
      }, 120);
    },
    [client, key, rows, url],
  );

  useEffect(
    () =>
      subscribe((event) => {
        if (event.t === "ready" || event.t === "resync") {
          pull();
          refreshTicks(Number.MAX_SAFE_INTEGER);
        } else if (event.t === "msg" && event.w === workspaceId) {
          pull();
        } else if (event.t === "rcpt" && event.w === workspaceId && !event.mine) {
          lastReceipt.current = Math.max(lastReceipt.current, event.s);
          refreshTicks(event.s);
        } else if (event.t === "typ" && event.w === workspaceId) {
          setTyping((t) => ({ ...t, [event.label]: Date.now() + TYPING_SHOWN_MS }));
        }
      }),
    [subscribe, pull, refreshTicks, workspaceId],
  );

  useEffect(
    () => () => {
      clearTimeout(pullTimer.current);
      clearTimeout(ticksTimer.current);
    },
    [],
  );

  // A message from someone ends their "typing"; otherwise it fades after a few seconds.
  const seen = useRef(initial.at(-1)?.seq ?? 0);
  useEffect(() => {
    const arrived = messages.filter((m) => m.seq > seen.current && !m.mine).map((m) => m.who);
    seen.current = Math.max(seen.current, messages.at(-1)?.seq ?? 0);
    if (arrived.length)
      setTyping((t) => Object.fromEntries(Object.entries(t).filter(([label]) => !arrived.includes(label))));
  }, [messages]);
  useEffect(() => {
    const until = Object.values(typing);
    if (!until.length) return;
    const timer = setTimeout(
      () => setTyping((t) => Object.fromEntries(Object.entries(t).filter(([, end]) => end > Date.now()))),
      Math.max(50, Math.min(...until) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [typing]);

  // Read receipts: only while the conversation is actually on screen.
  const last = messages.at(-1)?.seq ?? 0;
  useEffect(() => {
    const markRead = () => {
      if (last && document.visibilityState === "visible") acknowledge(workspaceId, { read: last });
    };
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [last, workspaceId, acknowledge]);

  /* ── Sending ────────────────────────────────────────────────────────────── */

  const { run } = useAction(sendWorkspaceMessageAction);

  const deliver = async (item: Outgoing) => {
    setOutbox((all) => all.map((o) => (o.clientId === item.clientId ? { ...o, failed: false } : o)));
    const result = await run({ workspaceId, body: item.body, clientId: item.clientId });
    if (result.ok) {
      client.setQueryData<Row[]>(key, (old = []) => merge(old, [result.data]));
      setOutbox((all) => all.filter((o) => o.clientId !== item.clientId));
      if (lastReceipt.current >= result.data.seq) refreshTicks(lastReceipt.current);
    } else {
      setOutbox((all) => all.map((o) => (o.clientId === item.clientId ? { ...o, failed: true } : o)));
    }
  };

  const send = () => {
    const body = text.trim();
    if (!body) return;
    setText("");
    lastTypingSent.current = 0;
    atBottom.current = true;
    const item = { clientId: newClientId(), body, createdAt: new Date().toISOString(), failed: false };
    setOutbox((all) => [...all, item]);
    void deliver(item);
  };

  const edit = (item: Outgoing) => {
    setOutbox((all) => all.filter((o) => o.clientId !== item.clientId));
    setText((current) => (current ? `${item.body}\n${current}` : item.body));
  };

  const onType = (value: string) => {
    setText(value);
    if (silent || readOnly || !value.trim() || Date.now() - lastTypingSent.current < TYPING_EVERY_MS) return;
    lastTypingSent.current = Date.now();
    void fetch(`/api/portal/workspaces/${workspaceId}/typing`, { method: "POST" }).catch(() => undefined);
  };

  /* ── Scrolling ──────────────────────────────────────────────────────────── */

  const typingText = typingLabel(Object.keys(typing));
  useLayoutEffect(() => {
    const el = list.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, outbox.length, typingText]);

  const onScroll = () => {
    const el = list.current;
    if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const loadOlder = async () => {
    const first = messages[0]?.seq;
    const el = list.current;
    if (!first || !el) return;
    setOlder((o) => ({ ...o, loading: true }));
    try {
      const page = await api<Row[]>(`${url}?before=${first}`);
      const height = el.scrollHeight;
      client.setQueryData<Row[]>(key, (old = []) => merge(page, old));
      setOlder({ loading: false, more: page.length >= PAGE });
      requestAnimationFrame(() => {
        el.scrollTop += el.scrollHeight - height; // stay where the reader was
      });
    } catch {
      setOlder((o) => ({ ...o, loading: false }));
    }
  };

  /* ── Render ─────────────────────────────────────────────────────────────── */

  const confirmed = new Set(messages.map((m) => m.clientId).filter(Boolean));
  const items: Item[] = [
    ...messages.map((m) => ({ ...m, key: m.clientId ?? `seq-${m.seq}`, tick: m.status })),
    ...outbox
      .filter((o) => !confirmed.has(o.clientId))
      .map((o) => ({
        key: o.clientId,
        side,
        who: "You",
        realName: null,
        mine: true,
        body: o.body,
        createdAt: o.createdAt,
        tick: (o.failed ? "failed" : "sending") as Tick,
        outgoing: o,
      })),
  ];
  const day = (m: Item) => workDateOf(new Date(m.createdAt), timezone);

  return (
    <div className="flex h-[calc(100dvh-22rem)] min-h-96 flex-col">
      <div
        ref={list}
        onScroll={onScroll}
        className="min-h-0 flex-1 scrollbar-thin space-y-1 overflow-y-auto px-4 py-5 sm:px-6"
        role="log"
        aria-label="Messages"
        tabIndex={0}
      >
        {older.more ? (
          <div className="pb-4 text-center">
            <Button variant="outline" size="sm" loading={older.loading} onClick={() => void loadOlder()}>
              Earlier messages
            </Button>
          </div>
        ) : null}
        {items.length ? null : (
          <EmptyState
            icon={MessagesSquare}
            title="No messages yet"
            description="Everyone on this project reads messages here."
          />
        )}
        {items.map((m, i) => {
          const previous = items[i - 1];
          const newDay = !previous || day(previous) !== day(m);
          const grouped = !newDay && previous.mine === m.mine && (m.mine || previous.who === m.who);
          return (
            <div key={m.key}>
              {newDay ? (
                <p className="py-3 text-center text-xs font-medium text-muted">{formatISODate(day(m))}</p>
              ) : null}
              <div className={cn("flex gap-3", m.mine && "flex-row-reverse", !grouped && "pt-3")}>
                <span className="w-8 shrink-0">{grouped || m.mine ? null : <Avatar name={m.who} />}</span>
                <div className={cn("max-w-[min(38rem,80%)]", m.mine && "flex flex-col items-end")}>
                  {grouped ? null : (
                    <p className="mb-1 flex flex-wrap items-baseline gap-x-2 px-1 text-xs text-muted">
                      <span className="font-semibold text-foreground">{m.mine ? "You" : m.who}</span>
                      {m.realName && !m.mine ? <span>({m.realName})</span> : null}
                      <span>{SIDE_LABEL[m.side]}</span>
                    </p>
                  )}
                  <div
                    className={cn(
                      "w-fit rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-line",
                      m.mine
                        ? "bg-primary text-primary-foreground"
                        : m.side === "GARVHEM"
                          ? "bg-brand-soft"
                          : "bg-surface-2",
                      m.outgoing?.failed && "ring-2 ring-brand/60",
                    )}
                    style={{ overflowWrap: "anywhere" }}
                  >
                    {m.body}
                    <span className="ml-3 inline-flex items-center text-[11px] whitespace-nowrap">
                      <time
                        dateTime={m.createdAt}
                        title={formatDateTime(m.createdAt, timezone)}
                        className="opacity-65"
                      >
                        {formatTime(m.createdAt, timezone)}
                      </time>
                      {m.tick ? <Ticks status={m.tick} /> : null}
                    </span>
                  </div>
                  {m.outgoing?.failed ? (
                    <p className="mt-1 flex items-center gap-3 px-1 text-xs">
                      <span className="text-danger">Not sent.</span>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                        onClick={() => m.outgoing && void deliver(m.outgoing)}
                      >
                        <RotateCw className="size-3" aria-hidden /> Try again
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                        onClick={() => m.outgoing && edit(m.outgoing)}
                      >
                        <PencilLine className="size-3" aria-hidden /> Edit
                      </button>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="h-6 shrink-0 truncate px-4 pt-1 text-xs text-muted sm:px-6" aria-live="off">
        {typingText ? (
          <>
            {typingText}
            <span className="motion-safe:animate-pulse">…</span>
          </>
        ) : connection === "offline" ? (
          "Reconnecting. New messages may take a few seconds."
        ) : null}
      </p>
      {readOnly ? null : (
        <form
          className="flex items-end gap-2 border-t border-border p-3 sm:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <Textarea
            aria-label="Message"
            placeholder={placeholder}
            rows={1}
            maxLength={4000}
            className="max-h-40 min-h-11 resize-none py-2.5"
            value={text}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
          />
          <Button
            type="submit"
            variant="brand"
            className="h-11"
            disabled={!text.trim()}
            aria-label="Send message"
          >
            <SendHorizontal aria-hidden />
          </Button>
        </form>
      )}
    </div>
  );
}
