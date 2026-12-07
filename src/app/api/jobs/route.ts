import { NextResponse } from "next/server";
import { loadFirstJobs } from "@/lib/first-jobs";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const maxMinutes = Number(params.get("maxMinutes"));
  const payload = await loadFirstJobs({
    city: params.get("city") || "",
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined,
    maxMinutes: Number.isFinite(maxMinutes) ? maxMinutes : undefined,
  });
  return NextResponse.json(payload);
}
