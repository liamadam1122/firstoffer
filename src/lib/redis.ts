/**
 * Upstash Redis over its REST API, shared by accounts and device sync.
 * Vercel's Upstash integration adds KV_REST_API_URL / KV_REST_API_TOKEN;
 * a direct Upstash setup uses UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN.
 */

function config(): { url: string; token: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  // https only, except a local test server (never on Vercel).
  const local =
    !process.env.VERCEL && /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/.test(url);
  if ((!/^https:\/\//.test(url) && !local) || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function redisConfigured(): boolean {
  return config() != null;
}

/** The REST token, only so a session key can be derived when nothing else is set. */
export function redisSecret(): string | null {
  return config()?.token ?? null;
}

export async function redis(args: (string | number)[]): Promise<unknown> {
  const cfg = config();
  if (!cfg) throw new Error("redis not configured");
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const data = (await res.json().catch(() => ({}))) as { result?: unknown; error?: string };
  if (!res.ok || data.error) throw new Error(data.error || `redis ${res.status}`);
  return data.result;
}
