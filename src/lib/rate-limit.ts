import { sql } from "@/lib/db";

/**
 * Durable rate limiter (Postgres when DATABASE_URL is set, PGlite locally).
 * Survives deploys and is shared across instances.
 */
export async function takeToken(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const bucket = key.slice(0, 200);
  const now = Date.now();
  const windowStart = new Date(now - (now % windowMs));

  try {
    const rows = await sql<{
      window_start: string | Date;
      hit_count: number;
    }>(
      `insert into rate_limits (bucket_key, window_start, hit_count)
       values ($1, $2, 1)
       on conflict (bucket_key) do update
         set window_start = case
               when rate_limits.window_start < $2 then $2
               else rate_limits.window_start
             end,
             hit_count = case
               when rate_limits.window_start < $2 then 1
               else rate_limits.hit_count + 1
             end
       returning window_start, hit_count`,
      [bucket, windowStart.toISOString()],
    );
    const hit = rows[0];
    if (!hit) return false;
    return Number(hit.hit_count) <= limit;
  } catch {
    // Fail closed on limiter faults so third parties aren't hammered blindly.
    return false;
  }
}
