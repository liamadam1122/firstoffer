# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Unblock FirstOffer publish: one person per paid account, close open email relay, republish.

## Done

- Status and cancel require `clientRef` that matches Stripe `client_reference_id` / metadata before granting paid or canceling.
- Checkout rejects missing/invalid `clientRef` (no shared `anon` owner).
- Client status/cancel/success pass `clientRef`.
- Removed unused `/api/email/send` and `send-mail.ts`.

## Check

`npm run build`. Cancel/status without matching `clientRef` must not mutate Stripe or mark paid. No `/api/email/send` route.

## Next

Push branch, open/merge if needed, call publish-app again, confirm live URL.
