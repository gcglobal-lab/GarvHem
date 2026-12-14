export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { env } = await import("@/lib/env");
    const { listenUrl } = await import("@/lib/db-url");
    const e = env(); // fail fast on missing configuration
    if (e.NODE_ENV !== "production") return;
    // Allowed, but worth knowing about before real users arrive.
    const warn = (message: string) => console.warn(`[startup] ${message}`);
    if (!process.env.VERCEL && !e.TRUST_PROXY)
      warn("TRUST_PROXY is off: client IPs are unknown and IP rate limits are shared by everyone.");
    if (process.env.VERCEL && e.STORAGE_PROVIDER === "local")
      warn(
        "STORAGE_PROVIDER is local, but Vercel does not keep files: uploads will disappear. Use supabase.",
      );
    if (!e.TURNSTILE_SECRET_KEY) warn("Turnstile is off: the public lead form has no bot challenge.");
    if (e.EMAIL_PROVIDER === "console")
      warn("EMAIL_PROVIDER is console: no emails are sent, so password reset by email is off.");
    if (!listenUrl(e))
      warn("No session-mode database URL: live messages poll instead (set REALTIME_DATABASE_URL).");
  }
}
