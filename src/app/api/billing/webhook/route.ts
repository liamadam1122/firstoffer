import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { UID_KEY, forgetAccountPlan, liveSubscription } from "@/lib/billing-account";
import { getStripe } from "@/lib/stripe";

/**
 * Stripe → firstoffer. There is no database: whether someone has paid is always
 * read from Stripe itself (lib/billing-account), so renewals, failed cards and
 * cancels already show up on the next status check. This endpoint does the
 * things that can't wait for that:
 *
 * - drops the short plan cache for the account, so a change shows at once;
 * - a dispute (chargeback) stops the subscription, so we never charge that
 *   card again;
 * - an early fraud warning refunds the charge and stops the subscription.
 *   Refunding 5 costs less than losing a dispute (amount + dispute fee) and
 *   keeps the dispute rate low.
 *
 * Failed renewals (invoice.payment_failed) need nothing here: Stripe retries
 * the card and emails the customer (Dashboard > Billing > Revenue recovery),
 * and access stays on while it's past_due.
 *
 * Subscribe the endpoint to exactly the events in HANDLED.
 */
const HANDLED = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
  "charge.dispute.created",
  "radar.early_fraud_warning.created",
] as const;
void HANDLED;

function idOf(ref: string | { id: string } | null | undefined): string | null {
  if (!ref) return null;
  return typeof ref === "string" ? ref : ref.id;
}

async function forgetCustomer(stripe: Stripe, customerId: string | null) {
  if (!customerId) return;
  const customer = await stripe.customers.retrieve(customerId);
  if (!customer.deleted && customer.metadata?.[UID_KEY]) forgetAccountPlan(customer.metadata[UID_KEY]);
}

/** Stop billing the customer behind a charge. One plan per account, so the customer's live subscription is the one. */
async function stopSubscriptionForCharge(stripe: Stripe, chargeId: string, reason: string) {
  const charge = await stripe.charges.retrieve(chargeId);
  const customerId = idOf(charge.customer);
  if (!customerId) return;
  const sub = await liveSubscription(stripe, customerId);
  if (sub) {
    await stripe.subscriptions.cancel(
      sub.id,
      { cancellation_details: { comment: reason } },
      { idempotencyKey: `fo-stop-${sub.id}` },
    );
  }
  await forgetCustomer(stripe, customerId);
}

async function handle(stripe: Stripe, event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.client_reference_id) forgetAccountPlan(session.client_reference_id);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      const uid = sub.metadata?.[UID_KEY];
      if (uid) forgetAccountPlan(uid);
      else await forgetCustomer(stripe, idOf(sub.customer));
      return;
    }
    case "invoice.paid":
    case "invoice.payment_failed": {
      await forgetCustomer(stripe, idOf(event.data.object.customer));
      return;
    }
    case "charge.dispute.created": {
      const chargeId = idOf(event.data.object.charge);
      if (chargeId) await stopSubscriptionForCharge(stripe, chargeId, "Charge disputed");
      return;
    }
    case "radar.early_fraud_warning.created": {
      const warning = event.data.object;
      const chargeId = idOf(warning.charge);
      if (!chargeId) return;
      if (warning.actionable) {
        await stripe.refunds.create(
          { charge: chargeId, reason: "fraudulent" },
          { idempotencyKey: `fo-efw-refund-${warning.id}` },
        );
      }
      await stopSubscriptionForCharge(stripe, chargeId, "Early fraud warning");
      return;
    }
    default:
      return;
  }
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ ok: false, error: "Stripe isn’t connected." }, { status: 503 });
  }

  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ ok: false }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch {
    // Not signed by Stripe with our secret: ignore it.
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    await handle(stripe, event);
    return NextResponse.json({ ok: true });
  } catch (err) {
    // 500 makes Stripe retry later (with backoff, for up to 3 days).
    const code = (err as { code?: string })?.code;
    console.error(`[billing webhook] ${event.type} ${event.id} failed${code ? ` (${code})` : ""}`);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
