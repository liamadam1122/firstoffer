# Handoff

Updated: 8 Dec 2026, Europe/Madrid

## Objective

One slice: write a short application letter and send it only to a public employer address.

## Why this size

Want this one? was a labeled dump of the form, and nothing left the app. The letter, the address lookup, and Send belong together. Pay, accounts, and the deck stay as they are.

## Done this pass

- The letter uses the name, hobbies, what they’ve done, how far, and city. The photo stays on the email. Empty answers are left out. Pay is not added.
- They can edit the letter, then press Send.
- Send reads the posting and the company site. The address has to be on one of those pages. Press and privacy mailboxes are skipped.
- If no public address is found, the screen says so. If the mail server cannot be reached or refuses the letter, the screen says the letter was not sent. Neither case stores a sent time.

## Check

Against the dev server on http://127.0.0.1:3000. Amsterdam, Coolblue’s BBL Leerplek Retail Amsterdam West. The address filled in was solliciteren@coolblue.nl, read on https://www.coolblue.nl/vacatures. Send tried that mailbox. The screen said their mail server could not be reached, and the letter was not marked sent.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge. Outbound port 25 from this host cannot reach Coolblue’s mail server, so a letter does not leave.

## Next

The next slice waits for the next prompt.
