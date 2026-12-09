# firstoffer

too lazy to start searching? **firstoffer** is a deck of first jobs — supermarket, barista, server, shop floor, that kind of work. swipe right when you want more like it. swipe left when you want nothing like it.

## what it does

1. **Instruction** — right means more like this, left means nothing like this
2. **Form** — what you like, what you’ll do, how much, how far, and a city or your location
3. **Swipe** — paid in-person first jobs (cafe, retail, server, similar) and matching help-wanted posts within the miles or kilometers they set, from wherever they are
4. **Email** — Want this one? writes a formal application with only experience that fits that job, plus bracket blanks to fill. Open in your email sends it from their signed-in account. The “to” address comes from the posting or company site when one is public
5. **Saved** — jobs you marked more like this
5. **Paid** — Stripe Checkout weekly ($4) / monthly ($12) after the free cards

## run locally

```bash
npm install
cp .env.example .env.local   # optional until you wire Stripe
npm run dev
```

open [http://localhost:3000](http://localhost:3000)

## data rules

- Every card links to the posting
- Pay is shown only when the posting states a figure
- Hours and trip time are shown only from the posting or from two real coordinates
- The deck is paid in-person first jobs a teen can walk into — barista, supermarket, server, shop floor, light kitchen — plus matching help-wanted posts in that distance. CDL trucking, desk internships, and software new-grad roles are left out. Remote and online-only roles are left out. Volunteer boards are not in it
- No LinkedIn scrapers. Send delivers one letter, and only to an address on the posting or the company site
- Without Stripe keys, checkout says so and does not mark a plan paid

## Stripe

1. Create a Stripe account + two recurring Prices (weekly + monthly)
2. Put keys in `.env.local` (see `.env.example`)
3. `STRIPE_SECRET_KEY`, `STRIPE_PRICE_WEEKLY`, `STRIPE_PRICE_MONTHLY`, `APP_URL`
4. Optional webhook: point to `/api/billing/webhook` with `STRIPE_WEBHOOK_SECRET`
5. Without keys, the paywall says Stripe isn’t connected and does not mark a plan paid

## stack

- Next.js (App Router) + TypeScript + Tailwind
- Framer Motion for card swipe
- Stripe Checkout for subscriptions
- LocalStorage profile / saved jobs / billing flag (no account DB yet)

