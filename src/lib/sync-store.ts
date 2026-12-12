import { createHash } from "node:crypto";

/**
 * Per-account storage for device sync, in Upstash Redis over its REST API.
 * Vercel's Upstash integration adds KV_REST_API_URL / KV_REST_API_TOKEN;
 * a direct Upstash setup uses UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN.
 * Without either, sync is simply off and everything stays on the device.
 */

function config(): { url: string; token: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  // https only, except a local test server.
  const local = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/.test(url);
  if ((!/^https:\/\//.test(url) && !local) || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function syncConfigured(): boolean {
  return config() != null;
}

/** The key never contains the uid itself. */
function keyFor(uid: string): string {
  return `fo:sync:v1:${createHash("sha256").update(`firstoffer-sync\u0000${uid}`).digest("hex")}`;
}

async function command(args: (string | number)[]): Promise<unknown> {
  const cfg = config();
  if (!cfg) throw new Error("sync not configured");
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

/** Kept a year after the last change, then dropped. */
const TTL_S = 60 * 60 * 24 * 365;

export async function readSync(uid: string): Promise<{ blob: unknown; savedAt: string | null } | null> {
  const raw = await command(["GET", keyFor(uid)]);
  if (typeof raw !== "string" || !raw) return null;
  try {
    const parsed = JSON.parse(raw) as { blob?: unknown; savedAt?: string };
    return { blob: parsed.blob ?? null, savedAt: parsed.savedAt ?? null };
  } catch {
    return null;
  }
}

export async function writeSync(uid: string, blob: unknown): Promise<string> {
  const savedAt = new Date().toISOString();
  await command(["SET", keyFor(uid), JSON.stringify({ blob, savedAt }), "EX", TTL_S]);
  return savedAt;
}

export async function deleteSync(uid: string): Promise<void> {
  await command(["DEL", keyFor(uid)]);
}
