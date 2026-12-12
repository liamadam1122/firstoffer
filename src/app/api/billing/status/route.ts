import { NextResponse } from "next/server";
import { sessionUser } from "@/lib/auth/session";
import { hasDevAccess } from "@/lib/dev-access";
import { resolvePaidAccess } from "@/lib/paid-access";
import { stripeConfigured } from "@/lib/stripe";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/** Is this person's plan live? Answered from their account, never the browser. */
export async function GET(req: Request) {
  // Developer unlock: works even before Stripe keys exist.
  if (hasDevAccess(req)) {
    return NextResponse.json(
      { configured: true, signedIn: Boolean(sessionUser(req)), active: true, plan: "monthly", dev: true },
      { headers: NO_STORE },
    );
  }

  const signedIn = Boolean(sessionUser(req));
  if (!stripeConfigured()) {
    return NextResponse.json({ configured: false, signedIn, active: false, plan: null }, { headers: NO_STORE });
  }
  if (!signedIn) {
    return NextResponse.json({ configured: true, signedIn, active: false, plan: null }, { headers: NO_STORE });
  }

  const fresh = new URL(req.url).searchParams.get("fresh") === "1";
  const access = await resolvePaidAccess({ req, fresh });
  return NextResponse.json(
    { configured: true, signedIn, active: access.paid, plan: access.plan, endsAt: access.endsAt ?? null },
    { headers: NO_STORE },
  );
}
