# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

One slice: the deck is really for first jobs — supermarket, barista, server, shop floor — not CDL, desk internships, or software new-grad roles.

## Why this size

A teen pass still saw the deck treat “intern” and “new grad” as enough, so audit and Palantir engineering cards could pass. Liam asked for supermarket / barista / server stuff. That is one title gate, applied to career boards, help-wanted, and saved fallbacks.

## Done this pass

- `isFirstJobTitle` keeps walk-in roles (barista, cashier, server, retail, grocery, kitchen, busser, Coolblue shop/bike terms, and similar). A bare intern or new-grad title is not enough.
- CDL, trucking, software/engineering, internal audit, capital markets, product management, inside sales, and non-bike car delivery stay out.
- Help-wanted and the final deck both use that check. City-center-only pins are dropped, not shown without a trip.
- Saved fallbacks no longer include Figma / Robinhood / Coinbase / Databricks desk internships — only Blank Street barista and Coolblue floor roles.
- README says the deck is first jobs of that kind.

## Check

Against the dev server. Chicago, 12 miles: line cook, dishwasher, busser, barista/crepe maker, dog walker, retail grocery merchandiser. No CDL, no Palantir, no Robinhood audit, no inside sales. Barista / Coolblue titles keep. Software Engineer Intern and Capital Markets Intern drop.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge. Outbound mail can still fail when the mail cannot be reached, and that case is not marked sent. Tech Greenhouse boards are still queried; they just return nothing that passes the title gate.

## Next

The next slice waits for the next prompt.
