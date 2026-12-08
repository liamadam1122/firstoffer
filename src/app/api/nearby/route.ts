import { NextResponse } from "next/server";
import { readUnit } from "@/lib/distance";
import { loadFirstJobs } from "@/lib/first-jobs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const distance = Number(searchParams.get("distance"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "I need a location to look nearby." }, { status: 400 });
  }
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "That location doesn’t look right." }, { status: 400 });
  }

  const payload = await loadFirstJobs({
    lat,
    lng,
    distance: Number.isFinite(distance) ? distance : undefined,
    unit: readUnit(searchParams.get("unit")),
  });
  return NextResponse.json(payload);
}
