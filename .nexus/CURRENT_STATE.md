# Current state

Updated: 7 Dec 2026, Europe/Madrid

## Working

FirstOffer is the Next.js app on `main`: landing, onboarding, resume, swipe stack, nearby help, docs, tracker, and a Stripe paywall screen.

- Cards come from Greenhouse, Lever, and Remotive, with saved postings when a board is thin.
- Nearby takes a typed city or the browser location permission. Without Adzuna keys, saved boards show when they fall inside the radius: New York, Amsterdam, and the Bay Area. Pay is omitted unless the posting states it.
- Profile, tracker, and the billing flag live in localStorage. There is no account database.
- Stripe Checkout is wired. Without keys, the paywall says Stripe isn’t connected and does not mark a charge as paid.
- The screen uses three colors: paper `#F4F1EA`, ink `#1C1917`, pop `#2F6B58`. Source Serif 4 for titles, Source Sans 3 for the rest. Phone uses a bottom menu.

## Nexus

Cursor-only setup is in place: `.cursor/rules/nexus-core.mdc`, four commands, this file, and `HANDOFF.md`. Prompts to another model must carry the full task and the words “no follow-up questions.”

## Pending

Stripe and Adzuna still need Liam’s own keys in `.env.local` for live checkout and a live nearby scan beyond the saved boards.

## Blocked

Nothing.
