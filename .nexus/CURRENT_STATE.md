# Current state

Updated: 9 Dec 2026, Europe/Madrid

## Working

Auth + paywall + €5/month pass in progress on `cursor/auth-paywall-limits-884e`.

- Subscription-aware paid checks; durable DB rate limits.
- Cursor identity + Postgres account save/restore (`/login`, `/api/account`).
- Pay page: €5/month EUR via Stripe Checkout.
- OSM worldwide local cards already on main.

## Pending

- Merge + publish this branch.
- Liam adds Stripe secrets (€5 EUR monthly price) per plans/five-euro-billing.plan.md.

## Blocked

Nothing in code. Publish needs Stripe secrets for real charges (sample data until then).
