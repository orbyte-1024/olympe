import { getSessionCookie } from "better-auth/cookies";

// shortcut: fixed window kept in this server instance's memory; move to a shared store
// (Upstash/Redis) when the API runs on several instances.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;
const windows = new Map<string, { count: number; resetAt: number }>();

/** Returns the seconds to wait when `client` exceeded its quota, otherwise null. */
export function rateLimit(client: string, now = Date.now()): number | null {
  if (windows.size > 10_000) for (const [key, entry] of windows) if (entry.resetAt <= now) windows.delete(key);

  const entry = windows.get(client);
  if (!entry || entry.resetAt <= now) {
    windows.set(client, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS ? Math.ceil((entry.resetAt - now) / 1000) : null;
}

export function clientKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "anonymous";
}

/**
 * Applies the quota of `scope` per IP and, when a session cookie is present, per signed-in
 * session too, so one account cannot spread calls over many networks. Reads the cookie only:
 * no database round trip on AI routes. Returns the seconds to wait, or null.
 */
export function limitRequest(request: Request, scope: string, now = Date.now()): number | null {
  const byIp = rateLimit(`${scope}:ip:${clientKey(request)}`, now);
  const session = getSessionCookie(request);
  const bySession = session ? rateLimit(`${scope}:session:${session}`, now) : null;
  if (byIp === null && bySession === null) return null;
  return Math.max(byIp ?? 0, bySession ?? 0);
}

