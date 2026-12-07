# firstoffer

too lazy to start searching for a job, and your mom won't shut up about it? **firstoffer** is internships, first jobs, and nearby places that asked for help. swipe them, then apply on their site.

## what it does

1. **Onboarding** — name, where you wanna work, optional browser location, interests  
2. **Resume paste** — dump text once (local storage)  
3. **Swipe stack** — live Greenhouse / Lever / Remotive early-career cards (verified fallbacks if boards are thin)  
4. **Nearby help** — type a city or share browser location (Adzuna if keyed; otherwise saved boards inside the radius)  
5. **Right swipe** — tailored resume + cover + checklist, then you apply on their site  
6. **Tracker** — ready → submitted → interview → offer / closed  
7. **Paid** — Stripe Checkout weekly ($4) / monthly ($12) after free limits: full nearby radius, more daily unlocks, full tracker  

## run locally

```bash
npm install
cp .env.example .env.local   # optional until you wire Stripe / Adzuna
npm run dev
```

open [http://localhost:3000](http://localhost:3000)

```bash
npm run build
npm start
```

## data rules

- Every card has a **source URL**
- Pay is shown only when the posting states it
- Nearby takes a typed city or the browser location permission
- Without Adzuna keys, nearby shows saved boards that fall inside the radius. Those boards are in New York, Amsterdam, and the Bay Area
- No LinkedIn scrapers, no unauthorized apply bots
- Without Stripe keys, checkout says so and does not mark a plan paid

## Stripe (so it can cost money)

1. Create a Stripe account + two recurring Prices (weekly + monthly)  
2. Put keys in `.env.local` (see `.env.example`)  
3. `STRIPE_SECRET_KEY`, `STRIPE_PRICE_WEEKLY`, `STRIPE_PRICE_MONTHLY`, `APP_URL`  
4. Optional webhook: point to `/api/billing/webhook` with `STRIPE_WEBHOOK_SECRET`  
5. Without keys, the paywall says Stripe isn’t connected and does not mark a plan paid

## optional nearby live feed

Set `ADZUNA_APP_ID` + `ADZUNA_APP_KEY` for live local results. Without them, nearby shows saved boards in New York, Amsterdam, and the Bay Area when the city or location falls inside the radius.

## stack

- Next.js (App Router) + TypeScript + Tailwind  
- Framer Motion for card swipe  
- Stripe Checkout for subscriptions  
- LocalStorage profile / tracker / billing flag (no account DB yet)  

## product rules we kept

- Internships / early-career + local help asks  
- Human apply on company / org sites  
- Casual Gen Z copy  
- Money buys felt value (nearby + unlocks + tracker), not prestige chrome  

---

built for shipping something people might actually pay for — not mid-career LinkedIn homework.
