import { NextResponse } from "next/server";
import { normalizeClientRef } from "@/lib/billing-auth";
import { resolvePaidAccess } from "@/lib/paid-access";
import { stripeConfigured } from "@/lib/stripe";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("session_id");
  const clientRef = normalizeClientRef(searchParams.get("client_ref"));

  if (!stripeConfigured()) {
    return NextResponse.json({
      configured: false,
      active: false,
      plan: null,
    });
  }

  if (!sessionId || !clientRef) {
    return NextResponse.json({
      configured: true,
      active: false,
      plan: null,
    });
  }

  const access = await resolvePaidAccess({ clientRef, sessionId });
  return NextResponse.json({
    configured: true,
    active: access.paid,
    plan: access.plan,
  });
}
