# firstoffer

too lazy to start searching? **firstoffer** is a deck of first jobs — supermarket, barista, server, shop floor, that kind of work. swipe right when you want more like it. swipe left when you want nothing like it.

## what it does

1. **Instruction** — right means more like this, left means nothing like this
2. **Form** — what you like, what you’ll do, how much, how far, and a city or your location
3. **Swipe** — paid in-person first jobs (cafe, retail, server, similar) and matching help-wanted posts within the miles or kilometers they set, from wherever they are
4. **Email** — Want this one? writes a formal application with only experience that fits that job, plus bracket blanks to fill. Open in your email sends it from their signed-in account. The “to” address comes from the posting or company site when one is public
5. **Saved** — jobs you saved, with a status for each
6. **Free for everyone** — every card, the personal deck and email lookup, no account needed (an account only syncs your list across devices). The old €5/month plan, Stripe Checkout and the 3-card preview paywall are still in the code, switched off: set `NEXT_PUBLIC_PAYWALL=on` in Vercel and redeploy to bring them back
7. **Fresh ads only** — job ads older than 30 days are dropped; this week's ads come first and each card says when it was posted. Job boards are re-checked every 30–60 minutes, and the deck reloads when you come back to it after 30 minutes away
8. **Where ads come from** — Adzuna (UK, US, Canada, Brazil, Mexico and 10 European countries) and Careerjet (the rest of Western and Northern Europe, Poland, Czechia, Slovakia, Hungary, Ukraine and Latin America), plus Craigslist in North America. Each needs its free key in Vercel
9. **Never an empty deck** — when job ads are thin, nearby cafés, bars, restaurants, shops and hotels from OpenStreetMap (Overpass) fill it, labeled as places that may be hiring, never as job ads
10. **Open in Google Maps** — every card links to the business. With `GOOGLE_PLACES_API_KEY` set (free: only place IDs are requested) the link opens the exact place page; without it, a search for the name at its address or coordinates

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

## apps

Installable on iPhone (home screen), Android, Mac, Windows and Linux. Publishing a GitHub release builds and attaches the app files automatically. Setup, signing and App Store notes: [APPS.md](APPS.md).

## Stripe (off while the app is free)

Only used when `NEXT_PUBLIC_PAYWALL=on`. With the paywall off, checkout refuses new charges and anyone still on an old plan can cancel it from Plan and billing.

One recurring Price: **€5.00 EUR / month, tax included** (checkout refuses any other amount or currency).
Full dashboard + Vercel steps, tax choice (Managed Payments vs Stripe Tax), webhook events and key permissions: [STRIPE.md](STRIPE.md).

- Env: `STRIPE_SECRET_KEY` (restricted key), `STRIPE_PRICE_MONTHLY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_TAX_MODE`, `APP_URL`
- Without keys, the paywall says payments aren’t switched on and nobody can open the deck. Test with card `4242 4242 4242 4242`

## stack

- Next.js (App Router) + TypeScript + Tailwind
- Framer Motion for card swipe
- Stripe Checkout for subscriptions
- LocalStorage profile / saved jobs / billing flag (no account DB yet)

