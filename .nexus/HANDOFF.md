# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Two linked slices: (1) the deck is supermarket / barista / server first jobs only, and (2) the email is a formal draft that only keeps related experience, leaves bracket blanks, and opens in their own mail account.

## Why this size

Liam asked for first jobs like supermarket, barista, server, then for emails that are not shit: formal, related only (no soccer on a barista letter), blanks to fill, and send from their account with clear indicators.

## Done this pass

- `isFirstJobTitle` keeps walk-in roles. Bare intern / new-grad is not enough. CDL, desk internships, software roles stay out. City-center-only pins drop.
- Saved fallbacks are Blank Street barista and Coolblue floor roles only.
- The letter is formal. Only job-related hobbies and experience go in. Bracket blanks for phone, availability, and a short reason. A “Fill these in” list sits above the draft with the same markers.
- “from your account” stores their email. Open in your email uses mailto so Gmail/Mail sends from the account they are signed into — not the app’s SMTP.

## Check

Chicago first-job deck as before. Maya + barista: baking and snack stand stay; soccer and babysitting drop. Letter opens with Dear Hiring Manager, blanks marked, from-your-account required before mailto.

## Left as-is

Stripe keys still belong in `.env.local`. Full Gmail OAuth login is not wired (no extra API keys); mailto uses their signed-in mail app instead. The old SMTP send route remains in the repo but the UI no longer calls it.

## Next

The next slice waits for the next prompt.
