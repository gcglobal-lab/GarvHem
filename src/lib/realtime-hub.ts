import "server-only";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { db } from "./db";
import { listenUrl, pgOptions } from "./db-url";
import { env } from "./env";
import { CHANNEL, parseChannelEvent, publish, type RealtimeEvent } from "./realtime";

/*
 * One listening connection per server instance, shared by every stream the instance holds.
 *
 * It starts with the first stream and closes a minute after the last one. Until LISTEN is proven to work
 * (a NOTIFY sent through the normal pool must come back), and whenever the connection is lost, streams get
 * a `resync` every few seconds instead: the portal falls back to quick polling and never goes stale.
 */

export type HubEvent = RealtimeEvent | { t: "resync" };

export type Subscriber = {
  userId: string;
  /** Workspaces this stream may hear about; `all` for admins. Refreshed while the stream is open. */
  scope: { all: boolean; workspaces: ReadonlySet<string> };
  send(event: HubEvent): void;
};

const FALLBACK_EVERY_MS = 3_000;
const KEEPALIVE_EVERY_MS = 25_000;
const PROBE_TIMEOUT_MS = 5_000;
const IDLE_CLOSE_MS = 60_000;
const MAX_RETRY_MS = 60_000;

function wants(sub: Subscriber, event: HubEvent) {
  switch (event.t) {
    case "resync":
      return true;
    case "ntf":
      return event.us.includes(sub.userId);
    case "typ":
      return event.u !== sub.userId && (sub.scope.all || sub.scope.workspaces.has(event.w));
    default:
      return sub.scope.all || sub.scope.workspaces.has(event.w);
  }
}

class Hub {
  private readonly subscribers = new Set<Subscriber>();
  private readonly probes = new Map<string, () => void>();
  private client: Client | null = null;
  /** Bumped on every start and stop, so callbacks from an older connection do nothing. */
  private generation = 0;
  private mode: "off" | "starting" | "live" | "fallback" = "off";
  private retryMs = 1_000;
  private warned = false;
  private fallbackTimer: NodeJS.Timeout | undefined;
  private keepaliveTimer: NodeJS.Timeout | undefined;
  private retryTimer: NodeJS.Timeout | undefined;
  private idleTimer: NodeJS.Timeout | undefined;

  subscribe(sub: Subscriber): () => void {
    this.subscribers.add(sub);
    clearTimeout(this.idleTimer);
    if (this.mode === "off") void this.start();
    return () => {
      this.subscribers.delete(sub);
      if (!this.subscribers.size) {
        clearTimeout(this.idleTimer);
        this.idleTimer = setTimeout(() => this.stop(), IDLE_CLOSE_MS);
        this.idleTimer.unref();
      }
    };
  }

  streamsOf(userId: string) {
    let n = 0;
    for (const sub of this.subscribers) if (sub.userId === userId) n += 1;
    return n;
  }

  private async start() {
    const generation = ++this.generation;
    this.mode = "starting";
    this.startFallback();
    const e = env();
    const url = listenUrl(e);
    if (!url) {
      this.mode = "fallback";
      this.warn("no session-mode database URL (see REALTIME_DATABASE_URL), so the portal polls instead");
      return;
    }
    const client = new Client({
      ...pgOptions({ ...e, DATABASE_URL: url }),
      application_name: "garvhem-realtime",
      connectionTimeoutMillis: 8_000,
      keepAlive: true,
    });
    client.on("notification", (n) => this.receive(n.payload));
    client.on("error", (error) => this.lost(generation, error));
    client.on("end", () => this.lost(generation, new Error("connection closed")));
    this.client = client;
    try {
      await client.connect();
      await client.query(`LISTEN ${CHANNEL}`);
      if (generation !== this.generation) throw new Error("stopped while starting");
      await this.probe();
      if (generation !== this.generation) return;
      this.mode = "live";
      this.retryMs = 1_000;
      this.stopFallback();
      this.broadcast({ t: "resync" }); // whatever was published before LISTEN began
      this.keepaliveTimer = setInterval(() => {
        client.query("SELECT 1").catch((error: unknown) => this.lost(generation, error));
      }, KEEPALIVE_EVERY_MS);
      this.keepaliveTimer.unref();
    } catch (error) {
      if (generation === this.generation) this.lost(generation, error);
      else void client.end().catch(() => undefined);
    }
  }

  /** Sent through the application's own pool: proves that other connections reach this listener. */
  private probe() {
    const id = randomUUID();
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.probes.delete(id);
        reject(new Error("LISTEN is not receiving notifications (is this a transaction pooler?)"));
      }, PROBE_TIMEOUT_MS);
      this.probes.set(id, () => {
        clearTimeout(timer);
        this.probes.delete(id);
        resolve();
      });
      publish(db, { t: "probe", id }).catch((error: unknown) => {
        clearTimeout(timer);
        this.probes.delete(id);
        reject(error instanceof Error ? error : new Error("probe failed"));
      });
    });
  }

  private receive(payload: string | undefined) {
    const event = parseChannelEvent(payload);
    if (!event) return;
    if (event.t === "probe") this.probes.get(event.id)?.();
    else this.broadcast(event);
  }

  private broadcast(event: HubEvent) {
    for (const sub of this.subscribers) if (wants(sub, event)) sub.send(event);
  }

  private lost(generation: number, error: unknown) {
    if (generation !== this.generation) return;
    this.generation += 1;
    this.closeClient();
    if (!this.subscribers.size) {
      this.mode = "off";
      this.stopFallback();
      return;
    }
    this.mode = "fallback";
    this.startFallback();
    this.broadcast({ t: "resync" }); // events may have been missed
    this.warn(error instanceof Error ? error.message : "connection lost");
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => {
      if (this.mode === "fallback" && this.subscribers.size) void this.start();
    }, this.retryMs);
    this.retryTimer.unref();
    this.retryMs = Math.min(this.retryMs * 2, MAX_RETRY_MS);
  }

  private stop() {
    if (this.subscribers.size) return;
    this.generation += 1;
    this.mode = "off";
    this.closeClient();
    this.stopFallback();
    clearTimeout(this.retryTimer);
  }

  private closeClient() {
    clearInterval(this.keepaliveTimer);
    const client = this.client;
    this.client = null;
    void client?.end().catch(() => undefined);
  }

  private startFallback() {
    if (this.fallbackTimer) return;
    this.fallbackTimer = setInterval(() => this.broadcast({ t: "resync" }), FALLBACK_EVERY_MS);
    this.fallbackTimer.unref();
  }

  private stopFallback() {
    clearInterval(this.fallbackTimer);
    this.fallbackTimer = undefined;
  }

  private warn(reason: string) {
    if (this.warned) return;
    this.warned = true;
    console.warn(`[realtime] live updates are polling: ${reason}`);
  }
}

const globalForHub = globalThis as unknown as { realtimeHub?: Hub };

/** One per process, even when several route bundles load this module. */
export const realtimeHub = () => (globalForHub.realtimeHub ??= new Hub());
