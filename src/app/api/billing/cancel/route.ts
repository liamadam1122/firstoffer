import { NextResponse } from "next/server";
import { sameOrigin, sessionUser } from "@/lib/auth/session";
import { UID_KEY, accountPlan, forgetAccountPlan, planEndsAt } from "@/lib/billing-account";
import { getStripe, stripeConfigured } from "@/lib/stripe";

const ENDED = new Set(["canceled", "unpaid", "incomplete_expired"]);
const OFF = "Stripe isn’t connected, so nothing was charged.";

/**
 * Cancel the signed-in account's plan at the end of the period they already
 * paid for: no more charges, but they keep access until then (what people
 * expect, and what EU consumer rules lean towards). Only the account's own
 * subscription can be touched. Changing their mind later is done in the
 * Stripe customer portal (/api/billing/portal).
 */
export async function POST(req: Request) {
  if (!stripeConfigured()) {
    return NextResponse.json(
      { ok: false, configured: false, active: false, ended: false, error: OFF },
      { status: 503 },
    );
  }
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { ok: false, configured: false, active: false, ended: false, error: OFF },
      { status: 503 },
    );
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ ok: false, configured: true, active: false, ended: false }, { status: 403 });
  }
  const user = sessionUser(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, configured: true, active: false, ended: false, error: "Sign in to manage your plan." },
      { status: 401 },
    );
  }

  try {
    const current = await accountPlan(stripe, user, { fresh: true });
    const sub = current.subscription;
    if (!sub) {
      return NextResponse.json({ ok: true, configured: true, active: false, ended: true });
    }
    // Belt and braces: the subscription must sit on this account's customer.
    const owner = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    if (owner !== current.customerId || (sub.metadata?.[UID_KEY] && sub.metadata[UID_KEY] !== user.uid)) {
      return NextResponse.json({ ok: false, configured: true, active: false, ended: false }, { status: 403 });
    }
    // A payment that never went through has nothing left to use up: end it now.
    const canceled =
      sub.status === "past_due" || sub.status === "unpaid" || sub.status === "incomplete"
        ? await stripe.subscriptions.cancel(sub.id)
        : await stripe.subscriptions.update(sub.id, { cancel_at_period_end: true });
    forgetAccountPlan(user.uid);
    const ended = ENDED.has(canceled.status);
    const active = !ended && (canceled.status === "active" || canceled.status === "trialing");
    return NextResponse.json({
      ok: true,
      configured: true,
      active,
      ended,
      endsAt: active ? planEndsAt(canceled) : null,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        ended: false,
        error: "Stripe didn’t confirm the cancel, so the plan is still on.",
      },
      { status: 400 },
    );
  }
}
