# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Ship security blockers + real account login saver + €5/month polished billing so OSM cards can publish.

## Done

- Paid access requires live Stripe subscription (active/trialing).
- Durable rate limits (Postgres/PGlite) on jobs, nearby, geocode, email-find.
- `/login` + `/api/me` + `/api/account` keyed by Cursor identity.
- Monthly plan €5 EUR; Checkout validates 500 cents + eur.
- Plan doc: store `plans/five-euro-billing.plan.md`.

## Check

`npm run build`. Login restores account. Billing shows €5/month. Cancel drops paid.

## Next

PR → merge → publish-app. Liam fills Stripe secrets from the plan (not chat).
