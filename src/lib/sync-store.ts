import { createHash } from "node:crypto";

import { redis, redisConfigured } from "@/lib/redis";

/**
 * Per-account storage for device sync, in Upstash Redis (see lib/redis.ts).
 * Without it, sync is simply off and everything stays on the device.
 */

export function syncConfigured(): boolean {
  return redisConfigured();
}

/** The key never contains the uid itself. */
function keyFor(uid: string): string {
  return `fo:sync:v1:${createHash("sha256").update(`firstoffer-sync\u0000${uid}`).digest("hex")}`;
}

const command = redis;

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
