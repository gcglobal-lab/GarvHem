import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { AppError } from "@/lib/errors";
import { enforceLimit } from "@/lib/rate-limit";
import { realtimeHub, type Subscriber } from "@/lib/realtime-hub";
import { latestMessages, streamScope, toStreamEvent, type StreamEvent } from "@/server/realtime";

export const dynamic = "force-dynamic";
/** Allowed on every Vercel plan. The stream ends itself first and the browser reconnects at once. */
export const maxDuration = 60;

const LIFETIME_MS = 48_000; // plus up to 6 s, so reconnects spread out
const HEARTBEAT_MS = 20_000;
const RECHECK_MS = 20_000;
const STREAMS_PER_USER = 8;
const PADDING = `:${" ".repeat(2048)}\n\n`; // pushes the first event past browser and proxy buffers

/**
 * Server-Sent Events for the portal: new messages, receipts, typing and notification pings for the
 * workspaces this person can open. Nothing here carries content; see src/lib/realtime.ts.
 */
export const GET = handler("portal.stream", async (req) => {
  const user = await requireUser({ allowClient: true });
  await enforceLimit(`stream:${user.id}`, 40, 60, "Too many connections. Please wait a moment.");
  const hub = realtimeHub();
  if (hub.streamsOf(user.id) >= STREAMS_PER_USER)
    throw new AppError("RATE_LIMITED", "Too many open tabs. Close a few and try again.");
  const scope = await streamScope(user.id, user.sessionId);
  if (!scope) throw new AppError("UNAUTHENTICATED", "Your session has ended. Please sign in again.");

  const encoder = new TextEncoder();
  let close = () => {};

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let open = true;
      const write = (chunk: string) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          close();
        }
      };
      const send = (event: StreamEvent) => write(`data: ${JSON.stringify(event)}\n\n`);

      const subscriber: Subscriber = {
        userId: user.id,
        scope,
        send: (event) => send(toStreamEvent(event, user.id)),
      };
      // Subscribe before reading the newest messages, so nothing falls between the two.
      const unsubscribe = hub.subscribe(subscriber);

      const heartbeat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);
      const recheck = setInterval(() => {
        streamScope(user.id, user.sessionId).then(
          (fresh) => {
            if (fresh) subscriber.scope = fresh;
            else close();
          },
          () => undefined, // a database hiccup is not a reason to drop the stream
        );
      }, RECHECK_MS);
      const end = setTimeout(() => close(), LIFETIME_MS + Math.random() * 6_000);

      close = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        clearInterval(recheck);
        clearTimeout(end);
        unsubscribe();
        req.signal.removeEventListener("abort", close);
        try {
          controller.close();
        } catch {
          // already closed by the client
        }
      };
      req.signal.addEventListener("abort", close);

      write(PADDING);
      write("retry: 1000\n\n");
      latestMessages(scope.all ? [] : [...scope.workspaces]).then(
        (ws) => send({ t: "ready", ws }),
        () => send({ t: "ready", ws: [] }),
      );
    },
    cancel() {
      close();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform keeps compression (which buffers) away; X-Accel-Buffering does the same for nginx.
      "Cache-Control": "private, no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
});
