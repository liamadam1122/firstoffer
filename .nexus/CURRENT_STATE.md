# Current state

Updated: 7 Dec 2026, Europe/Madrid

## Working

FirstOffer is a first-job swipe app on `main`.

- First open is the swipe instruction: right means more like this, left means nothing like this.
- The form before the deck asks what they like, what they’ll do, how much, how far (10, 15, or 20 minutes), and a city or live location.
- The deck is paid in-person first jobs and internships. New York and Amsterdam both return cards. Remote and online-only roles are left out. Volunteer boards are gone.
- Each card shows one number. It mixes how well the job fits the form with the pay the posting states. Scores opens fit, pay, and distance. A help-wanted posting, or one that asked for help, gets one short line. A normal posting does not.
- Card order follows that number. Right still means more like this. Left still means nothing like this.
- Each card has Want this one?. If that job already has an email here, the button says Already want this one?. It opens an email tab in the app, written from the form. They can edit it. Nothing hands off to a mail app.
- A card shows the pay figure only when the posting states one, and the hours or length the posting states. Minutes show only when both coordinates exist.
- Stripe weekly is $4 and monthly is $12 after the free cards. Other amounts are rejected. With no keys, checkout and cancel say Stripe isn’t connected and do not mark a charge paid. A declined, expired, or invalid checkout stays unpaid.
- The form and the resume text keep a draft if the tab closes before save. Two tabs: the last save is the profile that stays.
- Look is newsprint, black ink, and a highlighter stamp. Swipe is the main screen.

## Nexus

Cursor-only setup is in place. This pass did not call another model and did not install DeepAI.

## Pending

Stripe still needs Liam’s keys in `.env.local` before a real charge can happen.

## Blocked

Nothing.
