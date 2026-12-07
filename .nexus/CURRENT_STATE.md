# Current state

Updated: 7 Dec 2026, Europe/Madrid

## Working

FirstOffer is a first-job swipe app on `main`.

- First open is the swipe instruction: right means more like this, left means nothing like this.
- The form before the deck asks what they like, what they’ll do, how much, how far (10, 15, or 20 minutes), and a city or live location.
- The deck is paid first jobs and internships. New York and Amsterdam both return cards. Volunteer boards are gone.
- A card shows the pay figure only when the posting states one, the hours or length the posting states, and how far (minutes only when both coordinates exist).
- Stripe weekly is $4 and monthly is $12 after the free cards. With no keys, checkout says Stripe isn’t connected and does not mark a charge paid.
- Look is newsprint, black ink, and a highlighter stamp. Swipe is the main screen.

## Nexus

Cursor-only setup is in place. This pass did not call another model and did not install DeepAI.

## Pending

Stripe still needs Liam’s keys in `.env.local` before a real charge can happen.

## Blocked

Nothing.
