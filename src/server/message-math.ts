/** Pure: the ticks on a sender's own messages. Shared with the browser and unit-tested. */

export type TickStatus = "sent" | "delivered" | "read";

/** How far one recipient has got, and the newest message from before they joined. */
export type ReadPosition = { sinceSeq: number; deliveredSeq: number; lastSeq: number };

/**
 * One grey tick: saved. Two grey ticks: everyone it waits for has received it. Two blue ticks: everyone
 * has read it. A message waits for the people who were there when it was sent; if nobody was, it waits
 * for whoever is there now, so it still turns blue once someone joins and reads it.
 */
export function tickStatus(seq: number, recipients: readonly ReadPosition[]): TickStatus {
  const present = recipients.filter((r) => r.sinceSeq < seq);
  const waitsFor = present.length ? present : recipients;
  if (!waitsFor.length) return "sent";
  if (waitsFor.every((r) => r.lastSeq >= seq)) return "read";
  if (waitsFor.every((r) => Math.max(r.deliveredSeq, r.lastSeq) >= seq)) return "delivered";
  return "sent";
}

/** The status shown while a message is still on its way, or after it failed. */
export type OutgoingStatus = "sending" | "failed";

/** "Alex is typing", "Alex and DEV-2 are typing", "3 people are typing". */
export function typingLabel(labels: readonly string[]) {
  const unique = [...new Set(labels)];
  if (!unique.length) return "";
  if (unique.length === 1) return `${unique[0]} is typing`;
  if (unique.length === 2) return `${unique[0]} and ${unique[1]} are typing`;
  return `${unique.length} people are typing`;
}
