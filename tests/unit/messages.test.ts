import { describe, expect, it } from "vitest";
import { listenUrl } from "@/lib/db-url";
import { parseChannelEvent } from "@/lib/realtime";
import { workspaceMessageSchema, workspaceReceiptSchema } from "@/lib/validators/workspaces";
import { tickStatus, typingLabel, type ReadPosition } from "@/server/message-math";

const at = (lastSeq: number, deliveredSeq = lastSeq, sinceSeq = 0): ReadPosition => ({
  lastSeq,
  deliveredSeq,
  sinceSeq,
});

describe("message ticks", () => {
  it("go from one tick to two to blue as everyone receives and reads", () => {
    expect(tickStatus(10, [at(0, 9), at(0, 10)])).toBe("sent");
    expect(tickStatus(10, [at(0, 10), at(0, 12)])).toBe("delivered");
    expect(tickStatus(10, [at(10), at(9, 12)])).toBe("delivered");
    expect(tickStatus(10, [at(10), at(11)])).toBe("read");
  });
  it("treat reading as receiving", () => {
    expect(tickStatus(10, [at(10, 0)])).toBe("read");
    expect(tickStatus(10, [at(10, 0), at(0, 10)])).toBe("delivered");
  });
  it("stay at one tick when nobody else is in the conversation", () => {
    expect(tickStatus(5, [])).toBe("sent");
  });
  it("do not wait for people who joined after the message", () => {
    const newcomer = at(0, 0, 20);
    expect(tickStatus(10, [at(10), newcomer])).toBe("read");
    expect(tickStatus(25, [at(25), newcomer])).toBe("sent");
  });
  it("wait for the people there now when nobody was there at the time", () => {
    expect(tickStatus(10, [at(0, 0, 20)])).toBe("sent");
    expect(tickStatus(10, [at(30, 30, 20)])).toBe("read");
  });
});

describe("typing line", () => {
  it("names one or two people and counts more", () => {
    expect(typingLabel([])).toBe("");
    expect(typingLabel(["NOR-01"])).toBe("NOR-01 is typing");
    expect(typingLabel(["NOR-01", "Dana", "NOR-01"])).toBe("NOR-01 and Dana are typing");
    expect(typingLabel(["A", "B", "C"])).toBe("3 people are typing");
  });
});

describe("live updates", () => {
  it("listen on a session connection, never a transaction pooler", () => {
    const pooler = "postgresql://u:p@aws-0-x.pooler.supabase.com:6543/postgres";
    const session = "postgresql://u:p@aws-0-x.pooler.supabase.com:5432/postgres";
    const base = { DATABASE_URL: pooler, DIRECT_URL: undefined, REALTIME_DATABASE_URL: undefined };
    expect(listenUrl(base)).toBeNull();
    expect(listenUrl({ ...base, DIRECT_URL: session })).toBe(session);
    expect(listenUrl({ ...base, DATABASE_URL: session })).toBe(session);
    expect(listenUrl({ ...base, DATABASE_URL: `${session}?pgbouncer=true` })).toBeNull();
    expect(listenUrl({ ...base, REALTIME_DATABASE_URL: "postgresql://u:p@h/x" })).toBe(
      "postgresql://u:p@h/x",
    );
  });
  it("accept only well-formed events from the channel", () => {
    const msg = { t: "msg", w: "ws1", s: 4, u: "u1" };
    expect(parseChannelEvent(JSON.stringify(msg))).toEqual(msg);
    expect(parseChannelEvent(JSON.stringify({ ...msg, s: -1 }))).toBeNull();
    expect(parseChannelEvent(JSON.stringify({ ...msg, w: "a b" }))).toBeNull();
    expect(parseChannelEvent(JSON.stringify({ t: "shout", w: "ws1" }))).toBeNull();
    expect(parseChannelEvent("not json")).toBeNull();
    expect(parseChannelEvent(undefined)).toBeNull();
  });
});

describe("message input", () => {
  it("accepts a browser-chosen id for safe retries", () => {
    const ok = { workspaceId: "w1", body: "Hello", clientId: "0b0c5a4e-63a8-4c5e-9d55-0b6a1f0e8f11" };
    expect(workspaceMessageSchema.safeParse(ok).success).toBe(true);
    expect(workspaceMessageSchema.safeParse({ ...ok, clientId: "abc" }).success).toBe(false);
    expect(workspaceMessageSchema.safeParse({ workspaceId: "w1", body: "  " }).success).toBe(false);
  });
  it("needs a position for receipts", () => {
    expect(workspaceReceiptSchema.safeParse({ read: 3 }).success).toBe(true);
    expect(workspaceReceiptSchema.safeParse({}).success).toBe(false);
    expect(workspaceReceiptSchema.safeParse({ delivered: -1 }).success).toBe(false);
    expect(workspaceReceiptSchema.safeParse({ delivered: 1.5 }).success).toBe(false);
  });
});
