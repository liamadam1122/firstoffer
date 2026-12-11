# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Make firstoffer feel worth €5/month: paid-only, one €5/month plan, new design, animations and copy.

## Done

- Paid-only: unpaid browsers get `locked` (count) from `/api/jobs`, never cards. Email lookup needs a paid session.
- Paid check now also requires the Stripe subscription to be active/trialing/past_due (canceled plans lose access).
- One plan at €5/month (`PLAN_CENTS.monthly = 500`). Weekly kept server-side only for existing subscribers.
- New landing page, swipe deck (stack, stamps, undo, keyboard, toasts), locked paywall screen, saved list, copy pass.
- "Clear everything" keeps the plan and browser id.

## Check

Set Stripe test keys + a €5/month Price as `STRIPE_PRICE_MONTHLY`, pay with 4242 4242 4242 4242, swipe.

## Next

Merge the PR, set the €5 Stripe Price in production, publish.
