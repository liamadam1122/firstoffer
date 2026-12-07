# Handoff

Updated: 7 Dec 2026, Europe/Madrid

## Objective

Finish the path from landing through billing, and make nearby work from a typed city or live location for New York and Amsterdam.

## Why this size

The screens were already there. This pass connects them, keeps the three-color look, and makes nearby answer for the two cities with boards that are actually in those cities. No new payment provider, no invented charge, no new subscription.

## Done this pass

- Landing explains paste, swipe, and apply. Phone gets a bottom menu: swipe, nearby, tracker, upgrade.
- Nearby has a city field and a share-location button (the browser location permission). Typing New York or Amsterdam, or sharing a location in either city, returns saved boards inside 25 km. New York shows NYC Parks. Amsterdam shows Vrijwilligers Centrale Amsterdam, De Regenboog Groep, and Rode Kruis Amsterdam-Amstelland. A city with nothing in range says so.
- Pay on a card is only the figure from the posting. Those volunteer pages do not state pay, so the cards do not add one.
- Stripe still refuses checkout when the keys are missing and does not mark the browser paid.
- The stack waits for the boards instead of flashing saved cards first. A missing nearby radius no longer collapses the search to 5 km.

## Check

In the browser, against the dev server:

- Onboarding with a city, sample resume, then the stack. Skip advances. Open posting is the company’s URL. Unlock docs reaches the checklist.
- Tracker keeps Submitted after reload.
- Typed New York shows NYC Parks. Typed Amsterdam shows the three Amsterdam boards and not NYC Parks. Share location in New York returns NYC Parks. Share location in Amsterdam returns the Amsterdam boards.
- Billing’s weekly button says Stripe isn’t connected.
- On a phone-width stack, skip and unlock docs sit above the bottom menu.

## Left as-is

Stripe and Adzuna still need Liam’s keys in `.env.local` for a live charge or a live nearby scan past these saved boards.

## Next

The next slice waits for the next prompt.
