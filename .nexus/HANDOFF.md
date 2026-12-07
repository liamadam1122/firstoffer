# Handoff

Updated: 7 Dec 2026, Europe/Madrid

## Objective

One slice: a Want button, an email written in the app from the form, and in-person jobs only. The swipe stays.

## Why this size

The deck, the form, and New York / Amsterdam already work. This pass adds the button and the email tab, sorts on the device from likes, hours, and minutes, and drops remote or online-only roles. No new account, no paid job API, no outside model.

## Done this pass

- Want this one? sits on the card. After that job has an email, the button reads Already want this one?.
- The email tab is on the same screen. The draft uses their likes, hours, minutes, and city, plus the posting link. To, subject, and the email can be edited. It stays in this browser.
- The deck sorts on the device from likes, hours, and how close the job is when both coordinates exist. Right still pulls similar cards forward. Left pushes them back.
- Remote and online-only roles are left out. Cards still come from the free public boards (Greenhouse, Lever, Ashby, Coolblue). Pay is still only what the posting states.

## Check

Against the dev server on http://127.0.0.1:3000:

- New York shows a card with Want this one?, pay only when the posting states it, and the swipe buttons.
- Want this one? opens the email tab with a draft from the form. Editing the email keeps the new text. Back on the card, the button says Already want this one?.
- Amsterdam still loads in-person jobs. No remote card.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge. Reddit and Facebook did not return public posts from this host without a login, so those sources are not called.

## Next

The next slice waits for the next prompt.
