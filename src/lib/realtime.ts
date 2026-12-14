import "server-only";
import { z } from "zod";
import type { Db } from "./db";
import { id } from "./validators/common";

/*
 * Live updates for the portal.
 *
 * A write calls `publish()` with its own transaction. Postgres hands the NOTIFY, when that transaction
 * commits, to every server instance listening on the channel (src/lib/realtime-hub.ts), and each instance
 * passes it on to the browser streams it holds (/api/portal/stream). Events are pings with ids and
 * numbers, never content: the browser then fetches what changed through the normal, authorised endpoints.
 */

export const CHANNEL = "garvhem_rt";

const seq = z.number().int().min(0).max(2_147_483_647);

const eventSchema = z.discriminatedUnion("t", [
  /** A new message `s` in workspace `w`, written by `u`. */
  z.object({ t: z.literal("msg"), w: id, s: seq, u: id }),
  /** `u` has now received (and maybe read) workspace `w` up to message `s`. */
  z.object({ t: z.literal("rcpt"), w: id, s: seq, u: id }),
  /** `u` is writing in workspace `w`; others see `label` (a seat code or the client's name). */
  z.object({ t: z.literal("typ"), w: id, u: id, label: z.string().min(1).max(120) }),
  /** These people have a new notification. */
  z.object({ t: z.literal("ntf"), us: z.array(id).min(1).max(200) }),
  /** The hub's own self-test. */
  z.object({ t: z.literal("probe"), id: z.string().max(64) }),
]);

export type ChannelEvent = z.output<typeof eventSchema>;
export type RealtimeEvent = Exclude<ChannelEvent, { t: "probe" }>;

/** Anyone able to NOTIFY could send anything, so payloads are checked like any other input. */
export function parseChannelEvent(payload: string | undefined): ChannelEvent | null {
  if (!payload || payload.length > 8_000) return null;
  try {
    const parsed = eventSchema.safeParse(JSON.parse(payload));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Sends an event when `client`'s transaction commits, or at once outside a transaction. Inside a
 * transaction it shares its fate: a rolled-back write never announces itself.
 */
export async function publish(client: Db, event: ChannelEvent) {
  await client.$executeRaw`SELECT pg_notify(${CHANNEL}, ${JSON.stringify(event)})`;
}

/** Notification pings, a couple of hundred people per NOTIFY (payloads are capped at 8000 bytes). */
export async function publishNotified(client: Db, userIds: string[]) {
  for (let i = 0; i < userIds.length; i += 200)
    await publish(client, { t: "ntf", us: userIds.slice(i, i + 200) });
}
