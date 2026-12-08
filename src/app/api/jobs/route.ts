import { NextResponse } from "next/server";
import { readUnit } from "@/lib/distance";
import { loadFirstJobs } from "@/lib/first-jobs";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const distance = Number(params.get("distance"));
  const payload = await loadFirstJobs({
    city: params.get("city") || "",
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined,
    distance: Number.isFinite(distance) ? distance : undefined,
    unit: readUnit(params.get("unit")),
  });
  return NextResponse.json(payload);
}
