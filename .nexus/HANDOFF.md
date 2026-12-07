# Handoff

Updated: 7 Dec 2026, Europe/Madrid

## Objective

One slice: rebuild FirstOffer as a first-job swipe. Teens want paid work, not volunteer boards.

## Why this size

The instruction, the form, the deck, and the card contents are one product. Stripe prices stay $4 / $12. No new account system and no fake charge.

## Done this pass

- First screen tells them right is more like this and left is nothing like this.
- The form asks likes, what they’ll do, how much, how far, and a city or shared location. New York and Amsterdam resolve even if the geocoder is down.
- The deck loads first jobs and internships from Greenhouse, Lever, Ashby, and Coolblue’s public board. Saved copies fill in if a board is thin.
- Dropped NYC Parks, Vrijwilligers Centrale, Regenboog, Red Cross, and the other volunteer samples.
- Pay, hours, and minutes are copied from the posting or from two real coordinates. No invented wage.
- After the free cards, weekly $4 and monthly $12 open the rest. Checkout still refuses when Stripe isn’t connected.
- The screen is paper, ink, and a highlighter. The card is the main thing.

## Check

Against the dev server on http://127.0.0.1:3000:

- The form takes a city and opens the deck.
- New York shows Blank Street barista cards with the posted $17–$18 / hr and 15–25 hours.
- Left moves to the next card. Right keeps it and the next card follows.
- Amsterdam shows Coolblue’s bike courier at the posted €14,71 / hr, plus the store job and Databricks internships. No volunteer board.
- The weekly button says Stripe isn’t connected.
- Phone width still shows the card, both buttons, and the bottom nav.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge.

## Next

The next slice waits for the next prompt.
