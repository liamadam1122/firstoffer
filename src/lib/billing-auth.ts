import type Stripe from "stripe";

/** Browser-owned id tied to a paid checkout. One clientRef owns one paid plan. */
export function normalizeClientRef(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim().slice(0, 80);
  if (!/^fo_[a-z0-9]{6,24}$/i.test(clean)) return null;
  return clean;
}

export function sessionOwner(session: Stripe.Checkout.Session): string | null {
  const fromRef =
    typeof session.client_reference_id === "string"
      ? session.client_reference_id
      : "";
  const fromMeta =
    typeof session.metadata?.clientRef === "string"
      ? session.metadata.clientRef
      : "";
  return normalizeClientRef(fromRef) || normalizeClientRef(fromMeta);
}

export function ownsCheckoutSession(
  session: Stripe.Checkout.Session,
  clientRef: string,
): boolean {
  const owner = sessionOwner(session);
  return owner != null && owner === clientRef;
}

export function ownsSubscription(
  sub: Stripe.Subscription,
  clientRef: string,
): boolean {
  const fromMeta =
    typeof sub.metadata?.clientRef === "string" ? sub.metadata.clientRef : "";
  const owner = normalizeClientRef(fromMeta);
  return owner != null && owner === clientRef;
}
