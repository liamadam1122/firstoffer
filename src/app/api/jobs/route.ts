import { NextResponse } from "next/server";
import { loadHonestJobs } from "@/lib/fetch-jobs";

export async function GET() {
  const payload = await loadHonestJobs();
  return NextResponse.json(payload);
}
