# Current state

Updated: 7 Dec 2026, Europe/Madrid

## Working

FirstOffer is the Next.js app on `main`: onboarding, resume paste, swipe stack, nearby help, apply docs, tracker, and a Stripe paywall screen.

- Cards come from Greenhouse, Lever, and Remotive, with labeled fallbacks when a board is thin.
- Nearby uses Adzuna when those keys exist. Otherwise it shows labeled demo samples that link out.
- Profile, tracker, and the billing flag live in localStorage. There is no account database.
- Stripe Checkout is wired. Without keys, the paywall explains how to connect and does not pretend a charge succeeded.

## Nexus

Cursor-only setup (Option A) is in place: `.cursor/rules/nexus-core.mdc`, four commands, this file, and `HANDOFF.md`. No other Nexus files.

## Pending

The next prompt does the product work. This pass did not change the app.

## Blocked

Nothing.
