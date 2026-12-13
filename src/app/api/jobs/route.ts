import { NextResponse } from "next/server";
import { readUnit, toKm, type DistanceUnit } from "@/lib/distance";
import { PAID_NEARBY_RADIUS_KM, previewCount } from "@/lib/entitlements";
import { loadFirstJobs } from "@/lib/first-jobs";
import { resolveAccess } from "@/lib/paid-access";
import { readCoordPair } from "@/lib/query-coords";
import { readPreferParam } from "@/lib/taste";

/** Many feeds plus the map in one request: give slow public servers room. */
export const maxDuration = 60;

/** Swipe search respects the account distance (up to paid max). Free still caps card count. */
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
  const { lat, lng } = readCoordPair(params);
  const distance = Number(params.get("distance"));
  const unit = readUnit(params.get("unit"));

  const access = await resolveAccess({ req });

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
    client: {
      ip:
        req.headers.get("x-real-ip") ||
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "",
      userAgent: req.headers.get("user-agent") || "",
    },
    // Personal deck is part of the plan. Interest ids only, validated against the list.
    prefer: access.paid ? readPreferParam(params.get("prefer")) : [],
    // Subscribers see every ad and every kind of place, ranked on their device,
    // plus ads up to 10 of their own unit (km or mi) past their distance.
    everything: access.paid,
    beyondKm: access.paid && unit ? toKm(10, unit) : 0,
  });

  const all = payload.jobs;
  // Unpaid: a few real cards from the far edge of their distance. Nearby places go
  // first so actual job ads and the closest spots stay behind the plan.
  const jobs = access.paid
    ? all
    : [...all]
        .sort(
          (a, b) =>
            Number(Boolean(b.localPlace)) - Number(Boolean(a.localPlace)) ||
            (b.distanceKm ?? 0) - (a.distanceKm ?? 0),
        )
        .slice(0, previewCount(all.length));
  const shown = new Set(jobs.map((job) => job.id));
  const hidden = all.filter((job) => !shown.has(job.id));

  return NextResponse.json({
    ...payload,
    jobs,
    preview: !access.paid,
    /** Cards that exist near them but stay behind the plan. Never invented. */
    locked: hidden.length,
    /** How many of the locked cards are nearby places rather than job ads. */
    lockedPlaces: hidden.filter((job) => job.localPlace).length,
    paid: access.paid,
    plan: access.plan,
    beyond: access.paid ? (payload.beyond ?? []) : [],
  });
}
