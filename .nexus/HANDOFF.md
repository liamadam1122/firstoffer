# Handoff

Updated: 7 Dec 2026, Europe/Madrid

## Objective

One slice: each job card shows one number for fit and pay, a scores button for fit, pay, and distance, and a short line only when the posting asked for help. The paths the app can already hit stay safe. No new account, no coupon system, no password reset, no file upload, no paid API.

## Why this size

The deck, the form, and Stripe’s “not connected” checkout already exist. This pass adds the number on the card and closes the gaps those screens can actually reach: repeat clicks, a dropped save, two tabs, a bad price, and a slow request. It does not add a bank screen.

## Done this pass

- The card number mixes fit and stated pay. Distance is in that number only when the card already has minutes. Scores opens three lines: fit, pay, distance.
- If the posting says help wanted, or asks for help, the card says so in one line. A normal job post does not.
- Weekly stays $4 and monthly stays $12. Zero, negative, and other amounts are rejected. Checkout does not turn promotion codes on.
- With no Stripe keys, checkout and cancel say Stripe isn’t connected. Nothing is marked paid. A paid flag is kept only when Stripe reports a paid session. Expired, declined, and invalid sessions stay unpaid. Cancel drops access when Stripe says the subscription ended.
- Pay and show-jobs clicks ignore repeats while a request is in flight. Job, city, and checkout requests time out and try once, then stop.
- The form and resume text are written to a draft as they type, so back or close can restore them. A save reads the latest copy in this browser first, so the last save is a whole profile.
- City typing still works if location is denied. Whitespace-only city, with no pin, does not submit. Email addresses are trimmed, and a plus-address stays intact. Text is stored as text. There is no login and no password reset.

## Check

Against the dev server on http://127.0.0.1:3000:

- New York opens on Blank Street barista. The card shows 83, the posted $17–$18 / hr, and no help line. Scores opens fit 100, pay 58, distance —.
- A city of only spaces does not enable show jobs. A plus-address in the email tab keeps the plus. Stripe weekly says it isn’t connected. Amounts 0, -12, and 999999 are rejected. Weekly $4 and monthly $12 stay the only prices.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge. There is no resume file upload, so nothing new accepts a file. There is no account, so there is no password reset.

## Next

The next slice waits for the next prompt.
