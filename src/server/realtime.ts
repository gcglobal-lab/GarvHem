import "server-only";
import { effectivePermissions } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import type { HubEvent } from "@/lib/realtime-hub";

/** What a browser stream receives: ids and numbers, never content, and never who caused it. */
export type StreamEvent =
  /** First event of every stream: the newest message in each of the person's workspaces. */
  | { t: "ready"; ws: { w: string; s: number }[] }
  | { t: "msg"; w: string; s: number; mine: boolean }
  /** Someone (or, with `mine`, this person elsewhere) has received or read `w` up to `s`. */
  | { t: "rcpt"; w: string; s: number; mine: boolean }
  | { t: "typ"; w: string; label: string }
  | { t: "ntf" }
  /** Events may have been missed: fetch again. */
  | { t: "resync" };

export function toStreamEvent(event: HubEvent, userId: string): StreamEvent {
  switch (event.t) {
    case "msg":
    case "rcpt":
      return { t: event.t, w: event.w, s: event.s, mine: event.u === userId };
    case "typ":
      return { t: "typ", w: event.w, label: event.label };
    case "ntf":
      return { t: "ntf" };
    case "resync":
      return { t: "resync" };
  }
}

export type StreamScope = { all: boolean; workspaces: ReadonlySet<string> };

/**
 * What a stream may hear, or null once the session is over. Checked when the stream opens and again while
 * it stays open, so a revoked session, a deactivated account or a move to another client takes effect.
 */
export async function streamScope(userId: string, sessionId: string): Promise<StreamScope | null> {
  const [user, session] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { role: true, isActive: true, tokenVersion: true, mustChangePassword: true },
    }),
    db.session.findFirst({
      where: { familyId: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { tokenVersion: true },
    }),
  ]);
  if (!user?.isActive || user.mustChangePassword || session?.tokenVersion !== user.tokenVersion) return null;
  // workspaces.manage is never a manager option, so the role alone decides it.
  if (effectivePermissions(user.role, []).has("workspaces.manage"))
    return { all: true, workspaces: new Set() };
  const rows = await db.workspace.findMany({
    where: {
      endedAt: null,
      OR: [{ members: { some: { userId } } }, { seats: { some: { userId, endedAt: null } } }],
    },
    select: { id: true },
  });
  return { all: false, workspaces: new Set(rows.map((r) => r.id)) };
}

/** The newest message in each workspace, so a browser that reconnects knows whether it missed any. */
export async function latestMessages(workspaceIds: string[]) {
  if (!workspaceIds.length) return [];
  const rows = await db.workspaceMessage.groupBy({
    by: ["workspaceId"],
    where: { workspaceId: { in: workspaceIds } },
    _max: { seq: true },
  });
  return rows.map((r) => ({ w: r.workspaceId, s: r._max.seq ?? 0 }));
}
