# firstoffer

too lazy to start searching for a job, and your mom is up your ass about it? **firstoffer** swipes real openings — internships, early roles, and nearby places that publicly asked for help. we don’t invent jobs or pay.

## what it does

1. **Onboarding** — name, where you wanna work, optional browser location, interests  
2. **Resume paste** — dump text once (local storage)  
3. **Swipe stack** — live Greenhouse / Lever / Remotive early-career cards (verified fallbacks if boards are thin)  
4. **Nearby help** — geolocation → places/orgs that openly asked for help (Adzuna if keyed; otherwise labeled demo samples with real source links)  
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

## honesty rules

- Every card has a **source URL**  
- **Pay only when the posting states it** (Greenhouse pay widget / Remotive salary field / Adzuna non-predicted)  
- No LinkedIn scrapers, no unauthorized apply bots  
- Demo nearby samples are labeled `demo sample` and still link to real public boards  

## Stripe (so it can cost money)

1. Create a Stripe account + two recurring Prices (weekly + monthly)  
2. Put keys in `.env.local` (see `.env.example`)  
3. `STRIPE_SECRET_KEY`, `STRIPE_PRICE_WEEKLY`, `STRIPE_PRICE_MONTHLY`, `APP_URL`  
4. Optional webhook: point to `/api/billing/webhook` with `STRIPE_WEBHOOK_SECRET`  
5. Without keys, the paywall UI still shows and explains how to connect — **no fake successful charges**

## optional nearby live feed

Set `ADZUNA_APP_ID` + `ADZUNA_APP_KEY` for live local results. Without them, nearby uses a small honest demo sample of real volunteer/help boards, distance-sorted from your coords.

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
