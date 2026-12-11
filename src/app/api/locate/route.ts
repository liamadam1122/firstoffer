import { connection, NextResponse } from "next/server";

/**
 * Approximate location (city level) from the visitor's network, for when the
 * device won't share GPS: desktop apps, a denied prompt, location services off.
 * Vercel adds these headers to every request; no third-party lookup is made.
 */
export async function GET(req: Request) {
  await connection();
  const h = req.headers;
  const lat = Number(h.get("x-vercel-ip-latitude"));
  const lng = Number(h.get("x-vercel-ip-longitude"));
  const rawCity = h.get("x-vercel-ip-city");
  let city: string | null = null;
  if (rawCity) {
    try {
      city = decodeURIComponent(rawCity);
    } catch {
      city = rawCity;
    }
  }
  const ok =
    h.has("x-vercel-ip-latitude") &&
    h.has("x-vercel-ip-longitude") &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;
  if (!ok) {
    return NextResponse.json({ found: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(
    { found: true, lat, lng, city, country: h.get("x-vercel-ip-country") },
    { headers: { "Cache-Control": "no-store" } },
  );
}
