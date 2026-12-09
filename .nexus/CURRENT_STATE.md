# Current state

Updated: 9 Dec 2026, Europe/Madrid

## Working

FirstOffer is a first-job swipe app on this branch.

- Home is one brand-first composition: FirstOffer, one line about first jobs, one short supporting sentence, and a CTA into account or the deck.
- Account stores full name, email, phone, and an optional photo, plus the search fields (what you like, what you’ve done, miles/km, city). Notes and “from your account” reuse that email and phone.
- Pages in the nav: swipe, saved, account, feedback. Paywall and Stripe checkout stay in the codebase but are not gated in this slice.
- The deck stays floor first jobs within the distance they set. Formal letters keep bracket blanks and open in their own email via mailto.
- Soft mint-on-slate look with one warm pop color.

## Nexus

Cursor-only setup is in place.

## Pending

- Stripe keys still belong in `.env.local` when Liam wires the paywall.
- Waiting on user-pass, stress-pass, and design-pass before the copy and look fixes land for merge.

## Blocked

Nothing.
