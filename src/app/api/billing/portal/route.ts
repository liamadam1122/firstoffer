import { NextResponse } from "next/server";
import { sameOrigin, sessionUser } from "@/lib/auth/session";
import { findCustomer } from "@/lib/billing-account";
import { appBaseUrl, getStripe, stripeConfigured } from "@/lib/stripe";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Opens the Stripe customer portal for the signed-in account: change card,
 * download invoices, cancel, or undo a cancel. Only the account's own Stripe
 * customer (tagged with its Firebase uid) is ever used.
 * The portal must be saved once in the Dashboard (Settings > Billing > Customer portal).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403, headers: NO_STORE });
  const stripe = stripeConfigured() ? getStripe() : null;
  if (!stripe) {
    return NextResponse.json(
      { ok: false, error: "Payments aren’t switched on yet." },
      { status: 503, headers: NO_STORE },
    );
  }
  const user = sessionUser(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "signin", error: "Sign in to manage your plan." },
      { status: 401, headers: NO_STORE },
    );
  }

  try {
    const customer = await findCustomer(stripe, user);
    if (!customer) {
      return NextResponse.json(
        { ok: false, error: "There’s no plan on this account yet." },
        { status: 404, headers: NO_STORE },
      );
    }
    const portal = await stripe.billingPortal.sessions.create({
      customer: customer.id,
      return_url: `${appBaseUrl(req)}/billing`,
    });
    return NextResponse.json({ ok: true, url: portal.url }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Stripe didn’t open the billing page. Try again in a minute." },
      { status: 502, headers: NO_STORE },
    );
  }
}
