import { NextResponse } from "next/server";
import { findPlaceId, placeIdUrl, type MapsTarget } from "@/lib/maps-link";

/**
 * GET /api/maps?name=&addr=&lat=&lng= -> { url } pointing at the exact Google
 * Maps place, or { url: null } when there is no key or no confident match.
 * Answers are cached at the edge for a week; place IDs rarely change.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const name = (q.get("name") || "").trim().slice(0, 120);
  const address = (q.get("addr") || "").trim().slice(0, 200);
  const lat = q.has("lat") ? Number(q.get("lat")) : undefined;
  const lng = q.has("lng") ? Number(q.get("lng")) : undefined;
  const key = process.env.GOOGLE_PLACES_API_KEY;

  const none = (maxAge: number) =>
    NextResponse.json(
      { url: null },
      { headers: { "Cache-Control": `public, s-maxage=${maxAge}` } },
    );
  if (!name || !key) return none(300);
  if (!address && !(Number.isFinite(lat) && Number.isFinite(lng))) return none(3600);

  const target: MapsTarget = { name, address, lat, lng };
  let placeId: string | null = null;
  try {
    placeId = await findPlaceId(target, key);
  } catch {
    return none(60);
  }
  if (!placeId) return none(86400);
  return NextResponse.json(
    { url: placeIdUrl(target, placeId) },
    { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400" } },
  );
}
