# Handoff

Updated: 7 Dec 2026, Europe/Madrid

## Objective

One slice: make FirstOffer look like something a person would pay for, and keep swipe, nearby, billing, and tracker working.

## Why this size

Color, type, spacing, and buttons are one look. The copy edits only remove boast lines those screens were showing. No payment logic, no new data source, no new account system.

## Done this pass

- Three colors only: paper `#F4F1EA`, ink `#1C1917`, pop `#2F6B58`. Titles in Source Serif 4, body in Source Sans 3, with comfortable letter-spacing.
- Landing, swipe, nearby, billing, tracker, and the phone landing use that look. Loading, empty, error, and success states are still there. Buttons say what they do.
- Removed the on-screen boasts: “swipe real openings”, “we don’t invent jobs or pay”, “honesty first”, “pay not stated”, “not premium AI vibes”, “not invented remote salaries”, “no fantasy Shopify $140k”, “we never invent a successful charge”, “aim the beam”, the 01/02/03 grid, and the env-var list on billing.
- Pay text on a card is the figure from the posting. If the posting has no figure, the card does not add a label about it.
- The UI was written in this repo. No other model was called. No DeepAI install, no new subscription, no API key.

## Check

In the browser, against the dev server:

- Skip moves to the next card. Unlock docs opens that role’s resume, and copy changes to “copied”.
- Tracker lists the unlock. Changing the status to Submitted is still there after reload.
- Nearby shows cards and refresh finishes.
- Billing shows the canceled notice, and the weekly button answers that Stripe isn’t connected.
- On a phone-width stack, skip and unlock docs are on screen, and skip advances.

## Left as-is

Stripe and Adzuna still need Liam’s keys in `.env.local` when he wants a live charge or live nearby results.

## Next

The next slice waits for the next prompt.
