import { NextResponse } from "next/server";
import {
  FREE_NEARBY_RADIUS_KM,
  PAID_NEARBY_RADIUS_KM,
} from "@/lib/entitlements";
import { loadNearbyHelp } from "@/lib/nearby";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const paid = searchParams.get("paid") === "1";

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: "lat and lng required" },
      { status: 400 },
    );
  }
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "invalid coordinates" }, { status: 400 });
  }

  const rawRadius = searchParams.get("radiusKm");
  const requested =
    rawRadius == null || rawRadius === "" ? Number.NaN : Number(rawRadius);
  const cap = paid ? PAID_NEARBY_RADIUS_KM : FREE_NEARBY_RADIUS_KM;
  const radiusKm = Number.isFinite(requested)
    ? Math.min(Math.max(requested, 5), cap)
    : cap;

  const payload = await loadNearbyHelp({ lat, lng, radiusKm });
  return NextResponse.json({
    ...payload,
    paid,
    radiusCapKm: cap,
  });
}
