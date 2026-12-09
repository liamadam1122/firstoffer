# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Clear non-blocking-then-blocking security notes: server entitlement, fail-closed billing flag, email-find rate limits. Republish.

## Done

- `/api/jobs` and `/api/nearby` verify Stripe session+clientRef; free callers get truncated results and free radius.
- `/api/email/find` requires `clientRef` and rate-limits per ref and IP.
- `useStripeBilling` clears paid on status network failure.

## Check

`npm run build`. Unpaid requests get ≤ free browse/nearby caps. Email find without clientRef → 401; burst → 429.

## Next

Push, publish-app again, confirm live URL.
