# Current state

Updated: 9 Dec 2026, Europe/Madrid

## Working

FirstOffer is a first-job swipe app on this branch.

- Home is one brand-first composition: FirstOffer, one line about first jobs, one short supporting sentence, and a CTA into account or the jobs.
- Account stores full name, email, phone, and an optional photo, plus the search fields (what you like, what you’ve done, miles/km, city). Notes and “from your account” reuse that email and phone.
- Pages in the nav: home, swipe, saved, account, feedback. Paywall and Stripe checkout stay in the codebase but are not gated in this slice.
- The deck filters out late-night and bartender/cocktail roles. Letters drop workplace parentheticals so the title is not doubled. Write a note also lands in Saved. Open in email works even when employer `to` is empty.
- Soft mint-on-slate look with one warm pop color.

## Nexus

Cursor-only setup is in place.

## Pending

- Stripe keys still belong in `.env.local` when Liam wires the paywall.
- Design-pass and stress-pass AGREE. User-pass BLOCK fixes are on the branch; waiting on a fresh user AGREE before merge.

## Blocked

Do not merge until user-pass returns AGREE.
