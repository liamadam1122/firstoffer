import { NextResponse } from "next/server";
import { normalizeClientRef, ownsCheckoutSession } from "@/lib/billing-auth";
import { sameOrigin, sessionUser } from "@/lib/auth/session";
import { UID_KEY, findCustomer, forgetAccountPlan } from "@/lib/billing-account";
import { paidSession } from "@/lib/paid-access";
import { getStripe, stripeConfigured } from "@/lib/stripe";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Before accounts, a plan was tied to one browser (clientRef + checkout
 * session in localStorage). The first time that browser signs in, we move the
 * plan onto the account: the Stripe customer gets this uid and the account's
 * email. A plan that already belongs to another account is never moved.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403, headers: NO_STORE });
  const user = sessionUser(req);
  if (!user) return NextResponse.json({ ok: false, code: "signin" }, { status: 401, headers: NO_STORE });
  const stripe = stripeConfigured() ? getStripe() : null;
  if (!stripe) return NextResponse.json({ ok: false, code: "config" }, { status: 503, headers: NO_STORE });

  let body: { sessionId?: unknown; clientRef?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    body = {};
  }
  const clientRef = normalizeClientRef(body.clientRef);
  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim().slice(0, 200) : "";
  if (!clientRef || !/^cs_[A-Za-z0-9_]{10,190}$/.test(sessionId)) {
    return NextResponse.json({ ok: false, code: "nothing" }, { status: 400, headers: NO_STORE });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription"] });
    if (!ownsCheckoutSession(session, clientRef) || !paidSession(session)) {
      return NextResponse.json({ ok: false, code: "nothing" }, { headers: NO_STORE });
    }
    const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
    const sub = session.subscription && typeof session.subscription === "object" ? session.subscription : null;
    if (!customerId || !sub) return NextResponse.json({ ok: false, code: "nothing" }, { headers: NO_STORE });

    const customer = await stripe.customers.retrieve(customerId);
    if (customer.deleted) return NextResponse.json({ ok: false, code: "nothing" }, { headers: NO_STORE });
    const owner = customer.metadata?.[UID_KEY];
    if (owner && owner !== user.uid) {
      return NextResponse.json(
        { ok: false, code: "taken", error: "That plan is already saved to a different account." },
        { status: 409, headers: NO_STORE },
      );
    }
    // If this account already has its own customer with a plan, leave both alone.
    const mine = await findCustomer(stripe, user);
    if (mine && mine.id !== customerId) {
      return NextResponse.json({ ok: false, code: "has-own" }, { headers: NO_STORE });
    }

    await stripe.customers.update(customerId, {
      email: user.email,
      metadata: { [UID_KEY]: user.uid },
    });
    await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, [UID_KEY]: user.uid } });
    forgetAccountPlan(user.uid);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ ok: false, code: "stripe" }, { status: 502, headers: NO_STORE });
  }
}
