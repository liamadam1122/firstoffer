type Bucket = { resetAt: number; count: number };

const buckets = new Map<string, Bucket>();

/** Simple in-memory limiter. Returns true when the call is allowed. */
export function takeToken(
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const hit = buckets.get(key);
  if (!hit || now >= hit.resetAt) {
    buckets.set(key, { resetAt: now + windowMs, count: 1 });
    return true;
  }
  if (hit.count >= limit) return false;
  hit.count += 1;
  return true;
}
