import { NextResponse } from "next/server";
import { readUnit, toKm, type DistanceUnit } from "@/lib/distance";
import { FREE_BROWSE_CARDS, PAID_NEARBY_RADIUS_KM } from "@/lib/entitlements";
import { loadFirstJobs } from "@/lib/first-jobs";
import { clientIp, resolvePaidAccess } from "@/lib/paid-access";
import { readCoordPair } from "@/lib/query-coords";
import { takeToken } from "@/lib/rate-limit";

function clampDistance(
  distance: number | undefined,
  unit: DistanceUnit | undefined,
  maxKm: number,
): number | undefined {
  if (distance == null || !unit || !Number.isFinite(distance)) return distance;
  const requestedKm = toKm(distance, unit);
  if (requestedKm <= maxKm) return distance;
  return unit === "mi" ? maxKm / 1.609344 : maxKm;
}

export async function GET(req: Request) {
  const ip = clientIp(req);
  if (!(await takeToken(`jobs:ip:${ip}`, 40, 60_000))) {
    return NextResponse.json(
      { error: "Too many job lookups. Wait a minute." },
      { status: 429 },
    );
  }

  const params = new URL(req.url).searchParams;
  const { lat, lng } = readCoordPair(params);
  const distance = Number(params.get("distance"));
  const unit = readUnit(params.get("unit"));

  const access = await resolvePaidAccess({
    clientRef: params.get("client_ref"),
    sessionId: params.get("session_id"),
  });

  const cappedDistance = clampDistance(
    Number.isFinite(distance) ? distance : undefined,
    unit,
    PAID_NEARBY_RADIUS_KM,
  );

  const payload = await loadFirstJobs({
    city: params.get("city") || "",
    lat,
    lng,
    distance: cappedDistance,
    unit,
  });

  const jobs = access.paid
    ? payload.jobs
    : payload.jobs.slice(0, FREE_BROWSE_CARDS);

  return NextResponse.json({
    ...payload,
    jobs,
    paid: access.paid,
    plan: access.plan,
  });
}
