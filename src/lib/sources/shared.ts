import { haversineKm, type Pin } from "@/lib/nearby";

/** Helpers every job feed in this folder shares. */

export const MAX_AGE_DAYS = 30;

export function isoDate(raw?: string | number | null): string | undefined {
  if (raw == null || raw === "") return undefined;
  const t = typeof raw === "number" ? raw : Date.parse(String(raw));
  return Number.isFinite(t) ? new Date(t).toISOString() : undefined;
}

export function tooOld(postedAt?: string): boolean {
  if (!postedAt) return false;
  return Date.now() - Date.parse(postedAt) > MAX_AGE_DAYS * 86_400_000;
}

export function plain(text?: string | null): string {
  return (text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Distance from two real coordinates, rounded to 100 m. Null when either is missing. */
export function kmFrom(origin: Pin, lat?: number, lng?: number): number | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return Math.round(haversineKm(origin.lat, origin.lng, lat, lng) * 10) / 10;
}

export const FOOD_TITLE =
  /caf|barist|camarer|meser|garç|serveu|kellner|service|bedien|cameri|kelner|servit|servis|tjener|tarjoil|číšn|čašn|pincér|cook|koch|köch|kock|küche|kök|cocin|food|restaur|bak|bäck|panad|sandwich|pizza|kitchen|dish|spül|disk/i;

export function tagsFor(title: string): string[] {
  return FOOD_TITLE.test(title) ? ["food"] : ["shops"];
}

/**
 * Small in-memory cache for feeds that are POST-only or rate limited per day
 * (Next's fetch cache only covers GET). Per server instance, best effort.
 */
const memo = new Map<string, { at: number; value: unknown }>();
export async function cached<T>(key: string, ttlMs: number, run: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await run();
  memo.set(key, { at: Date.now(), value });
  if (memo.size > 400) {
    const oldest = [...memo.entries()].sort((a, b) => a[1].at - b[1].at).slice(0, 100);
    for (const [k] of oldest) memo.delete(k);
  }
  return value;
}
