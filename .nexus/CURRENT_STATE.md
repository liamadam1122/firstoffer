# Current state

Updated: 7 Dec 2026, Europe/Madrid

## Working

FirstOffer is the Next.js app on `main`: onboarding, resume paste, swipe stack, nearby help, apply docs, tracker, and a Stripe paywall screen.

- Cards come from Greenhouse, Lever, and Remotive, with saved postings when a board is thin.
- Nearby uses Adzuna when those keys exist. Otherwise it shows sample cards that link out.
- Profile, tracker, and the billing flag live in localStorage. There is no account database.
- Stripe Checkout is wired. Without keys, the paywall says Stripe isn’t connected and does not mark a charge as paid.
- The screen uses three colors: paper `#F4F1EA`, ink `#1C1917`, pop `#2F6B58`. Source Serif 4 for titles, Source Sans 3 for the rest.

## Nexus

Cursor-only setup is in place: `.cursor/rules/nexus-core.mdc`, four commands, this file, and `HANDOFF.md`. Prompts to another model must carry the full task and the words “no follow-up questions.”

## Pending

Stripe and Adzuna still need Liam’s own keys in `.env.local` for live checkout and live nearby results.

## Blocked

Nothing.
