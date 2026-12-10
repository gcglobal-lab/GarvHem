"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessagesSquare, SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { markWorkspaceReadAction, sendWorkspaceMessageAction } from "@/actions/workspaces";
import { usePortal } from "@/components/portal/providers";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { useAction } from "@/components/ui/use-action";
import { api } from "@/lib/client-api";
import { formatDateTime, formatISODate, formatTime, workDateOf } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { WorkspaceMessageRow } from "@/server/workspace-work";

const merge = (a: WorkspaceMessageRow[], b: WorkspaceMessageRow[]) =>
  [...new Map([...a, ...b].map((m) => [m.seq, m])).values()].sort((x, y) => x.seq - y.seq);

const SIDE_LABEL = { CLIENT: "Client", TEAM: "Team", GARVHEM: "Support" } as const;

export function MessagePanel({
  workspaceId,
  initial,
  placeholder,
  readOnly,
}: {
  workspaceId: string;
  initial: WorkspaceMessageRow[];
  placeholder: string;
  readOnly: boolean;
}) {
  const { timezone } = usePortal();
  const client = useQueryClient();
  const key = ["workspace-messages", workspaceId];
  const url = `/api/portal/workspaces/${workspaceId}/messages`;
  const [text, setText] = useState("");
  const [older, setOlder] = useState({ loading: false, more: initial.length >= 50 });
  const list = useRef<HTMLDivElement>(null);

  // Polls only while the tab is visible, and only asks for what is new.
  const { data: messages = initial } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const known = client.getQueryData<WorkspaceMessageRow[]>(key) ?? initial;
      const fresh = await api<WorkspaceMessageRow[]>(`${url}?after=${known.at(-1)?.seq ?? 0}`);
      return merge(client.getQueryData<WorkspaceMessageRow[]>(key) ?? known, fresh);
    },
    initialData: initial,
    refetchInterval: 5_000,
  });

  const { run, pending } = useAction(sendWorkspaceMessageAction, {
    onSuccess: (rows) => client.setQueryData<WorkspaceMessageRow[]>(key, (old = []) => merge(old, rows)),
  });

  const last = messages.at(-1)?.seq ?? 0;
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
    if (!last) return;
    void markWorkspaceReadAction({ workspaceId, seq: last }).then(() =>
      client.invalidateQueries({ queryKey: ["counts"] }),
    );
  }, [last, workspaceId, client]);

  const send = async () => {
    const body = text.trim();
    if (!body || pending) return;
    setText("");
    const result = await run({ workspaceId, body });
    if (!result.ok) setText(body); // give the words back
  };

  const loadOlder = async () => {
    const first = messages[0]?.seq;
    if (!first) return;
    setOlder((o) => ({ ...o, loading: true }));
    try {
      const rows = await api<WorkspaceMessageRow[]>(`${url}?before=${first}`);
      client.setQueryData<WorkspaceMessageRow[]>(key, (old = []) => merge(rows, old));
      setOlder({ loading: false, more: rows.length >= 50 });
    } catch {
      setOlder((o) => ({ ...o, loading: false }));
    }
  };

  const day = (m: WorkspaceMessageRow) => workDateOf(new Date(m.createdAt), timezone);

  return (
    <div className="flex h-[calc(100dvh-22rem)] min-h-96 flex-col">
      <div
        ref={list}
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
        {messages.length ? null : (
          <EmptyState
            icon={MessagesSquare}
            title="No messages yet"
            description="Everyone on this project reads messages here."
          />
        )}
        {messages.map((m, i) => {
          const previous = messages[i - 1];
          const newDay = !previous || day(previous) !== day(m);
          const grouped = !newDay && previous.who === m.who && previous.mine === m.mine;
          return (
            <div key={m.seq}>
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
                    )}
                    style={{ overflowWrap: "anywhere" }}
                  >
                    {m.body}
                    <time
                      dateTime={m.createdAt}
                      title={formatDateTime(m.createdAt, timezone)}
                      className="ml-3 text-[11px] opacity-65"
                    >
                      {formatTime(m.createdAt, timezone)}
                    </time>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {readOnly ? null : (
        <form
          className="flex items-end gap-2 border-t border-border p-3 sm:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Textarea
            aria-label="Message"
            placeholder={placeholder}
            rows={1}
            maxLength={4000}
            className="max-h-40 min-h-11 resize-none py-2.5"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <Button
            type="submit"
            variant="brand"
            className="h-11"
            loading={pending}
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
