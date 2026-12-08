# Handoff

Updated: 8 Dec 2026, Europe/Madrid

## Objective

One slice: jobs within the miles or kilometers they pick, from wherever they are, plus public help-wanted posts in that range, and sentences that sound like a person.

## Why this size

The deck was gated to New York and Amsterdam and the trip was in minutes. Help-wanted posts never left the career pages. The lines on screen read like a form. Those belong in one pass because the distance, the posts, and the words are what the person sees together.

## Done this pass

- How far is a number and a unit, miles or kilometers.
- The live location from the city page is the pin. A posting with no public place is left out. The deck is not limited to two cities.
- Help-wanted posts come from a public board that returns them. Facebook and Instagram don’t serve a public post from here, so they are skipped.
- Pay is copied only when the posting states a figure.
- The form, cards, score, block notice, letter, and send messages were rewritten. The block notice stays firm. The letter uses their answers as a short note.

## Check

Against the dev server on http://127.0.0.1:3000. Boston, 15 miles, live location. The deck showed Blank Street barista jobs and Craigslist help-wanted posts, with pay only where the post printed it. London at 15 km returned London jobs, not Amsterdam. The letter for Sam reads as a short note with 15 miles, not a field list.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge. Outbound mail can still fail when the mail server can’t be reached, and that case is not marked sent.

## Next

The next slice waits for the next prompt.
