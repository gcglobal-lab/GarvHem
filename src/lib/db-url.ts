import type { Env } from "./env";
import { SUPABASE_ROOT_CA } from "./supabase-ca";

type DbEnv = Pick<Env, "DATABASE_URL" | "DATABASE_SSL" | "DATABASE_CA_CERT">;

const LOCAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "db"]);

/**
 * node-postgres options. Remote connections are encrypted and the server certificate is verified:
 * against Supabase's own root for Supabase hosts, DATABASE_CA_CERT when set, or the system roots.
 */
const IGNORED_PARAMS = [
  "ssl",
  "sslmode",
  "sslaccept",
  "sslcert",
  "sslkey",
  "sslrootcert",
  "uselibpqcompat",
  "pgbouncer",
  "connection_limit",
];

/** Transaction poolers (Supabase port 6543, PgBouncer) cannot keep a LISTEN open. */
function isTransactionPooler(raw: string) {
  try {
    const url = new URL(raw);
    return url.port === "6543" || url.searchParams.get("pgbouncer") === "true";
  } catch {
    return true;
  }
}

/**
 * The connection that listens for live updates: REALTIME_DATABASE_URL when set, otherwise the first of
 * DATABASE_URL and DIRECT_URL that is not a transaction pooler. null means the portal polls instead.
 */
export function listenUrl(e: Pick<Env, "DATABASE_URL" | "DIRECT_URL" | "REALTIME_DATABASE_URL">) {
  if (e.REALTIME_DATABASE_URL) return e.REALTIME_DATABASE_URL;
  return [e.DATABASE_URL, e.DIRECT_URL].find((url) => url && !isTransactionPooler(url)) ?? null;
}

export function pgOptions(e: DbEnv) {
  const url = new URL(e.DATABASE_URL);
  // Handled below: in a URL these would override the explicit ssl option.
  for (const p of IGNORED_PARAMS) url.searchParams.delete(p);
  const local = LOCAL.has(url.hostname);
  const mode = e.DATABASE_SSL === "auto" ? (local ? "disable" : "verify") : e.DATABASE_SSL;
  if (mode === "disable") return { connectionString: url.toString(), ssl: false as const };
  const supabase = /\.supabase\.(co|com)$/.test(url.hostname);
  const ca = e.DATABASE_CA_CERT?.replace(/\\n/g, "\n") ?? (supabase ? SUPABASE_ROOT_CA : undefined);
  return { connectionString: url.toString(), ssl: { ca, rejectUnauthorized: mode === "verify" } };
}
