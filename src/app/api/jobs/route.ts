import { NextResponse } from "next/server";
import { readUnit, toKm, type DistanceUnit } from "@/lib/distance";
import {
  FREE_BROWSE_CARDS,
  FREE_NEARBY_RADIUS_KM,
  PAID_NEARBY_RADIUS_KM,
} from "@/lib/entitlements";
import { loadFirstJobs } from "@/lib/first-jobs";
import { resolvePaidAccess } from "@/lib/paid-access";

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
  const params = new URL(req.url).searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const distance = Number(params.get("distance"));
  const unit = readUnit(params.get("unit"));

  const access = await resolvePaidAccess({
    clientRef: params.get("client_ref"),
    sessionId: params.get("session_id"),
  });

  const maxKm = access.paid ? PAID_NEARBY_RADIUS_KM : FREE_NEARBY_RADIUS_KM;
  const cappedDistance = clampDistance(
    Number.isFinite(distance) ? distance : undefined,
    unit,
    maxKm,
  );

  const payload = await loadFirstJobs({
    city: params.get("city") || "",
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined,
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
