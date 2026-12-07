import { NextResponse } from "next/server";
import { loadFirstJobs } from "@/lib/first-jobs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const maxMinutes = Number(searchParams.get("maxMinutes"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "lat and lng required" }, { status: 400 });
  }
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "invalid coordinates" }, { status: 400 });
  }

  const payload = await loadFirstJobs({
    lat,
    lng,
    maxMinutes: Number.isFinite(maxMinutes) ? maxMinutes : 15,
  });
  return NextResponse.json(payload);
}
