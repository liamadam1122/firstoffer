import { NextResponse } from "next/server";
import { readUnit, toKm, type DistanceUnit } from "@/lib/distance";
import {
  FREE_NEARBY_PREVIEW,
  FREE_NEARBY_RADIUS_KM,
  PAID_NEARBY_RADIUS_KM,
} from "@/lib/entitlements";
import { loadFirstJobs } from "@/lib/first-jobs";
import { clientIp, resolvePaidAccess } from "@/lib/paid-access";
import { readCoordPair } from "@/lib/query-coords";
import { takeToken } from "@/lib/rate-limit";

function clampDistance(
  distance: number | undefined,
  unit: DistanceUnit | undefined,
  maxKm: number,
): number | undefined {
  if (distance == null || !unit || !Number.isFinite(distance)) {
    return unit === "mi" ? maxKm / 1.609344 : maxKm;
  }
  const requestedKm = toKm(distance, unit);
  if (requestedKm <= maxKm) return distance;
  return unit === "mi" ? maxKm / 1.609344 : maxKm;
}

export async function GET(req: Request) {
  const ip = clientIp(req);
  if (!(await takeToken(`nearby:ip:${ip}`, 40, 60_000))) {
    return NextResponse.json(
      { error: "Too many nearby lookups. Wait a minute." },
      { status: 429 },
    );
  }

  const { searchParams } = new URL(req.url);
  const { lat, lng } = readCoordPair(searchParams);
  const distance = Number(searchParams.get("distance"));
  const unit = readUnit(searchParams.get("unit")) ?? "km";

  if (lat == null || lng == null) {
    return NextResponse.json({ error: "I need a location to look nearby." }, { status: 400 });
  }

  const access = await resolvePaidAccess({
    clientRef: searchParams.get("client_ref"),
    sessionId: searchParams.get("session_id"),
  });

  const maxKm = access.paid ? PAID_NEARBY_RADIUS_KM : FREE_NEARBY_RADIUS_KM;
  const cappedDistance = clampDistance(
    Number.isFinite(distance) ? distance : undefined,
    unit,
    maxKm,
  );

  const payload = await loadFirstJobs({
    lat,
    lng,
    distance: cappedDistance,
    unit,
  });

  const jobs = access.paid
    ? payload.jobs
    : payload.jobs.slice(0, FREE_NEARBY_PREVIEW);

  return NextResponse.json({
    ...payload,
    jobs,
    paid: access.paid,
    plan: access.plan,
  });
}
