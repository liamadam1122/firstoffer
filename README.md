# firstoffer

too lazy to start searching for a job, and your mom is up your ass about it? i built **firstoffer** — the easiest job finder on the planet. enter your name, where you wanna work, paste your resume, and swipe. right-swipe unlocks a tailored resume + cover letter + apply checklist so you finish on the company site (no LinkedIn bots).

## what it does

1. **Onboarding** — name, location / remote vibe, interests  
2. **Resume paste** — dump text once (local demo storage)  
3. **Swipe stack** — curated internships + first jobs  
4. **Right swipe** — mock tailored docs + checklist + company careers link  
5. **Tracker** — ready → submitted → interview → offer / closed  

## run locally

```bash
npm install
npm run dev
```

open [http://localhost:3000](http://localhost:3000)

```bash
npm run build
npm start
```

## stack

- Next.js (App Router) + TypeScript + Tailwind  
- Framer Motion for card swipe  
- LocalStorage profile / tracker (no backend required for the demo)  
- Seed job inventory with official careers-page URLs only  

## demo notes

- Docs are a **local mock rewrite** grounded in your pasted resume + the job card (no API key needed). Swap in a real LLM later if you want.  
- Apply buttons open the **company careers page**. FirstOffer never auto-submits.  
- Data lives in your browser (`localStorage`). Use **reset demo** on Tracker to clear.  
- Tuned for **Mac desktop + iPhone** Safari/Chrome widths.

## product rules we kept

- Internships / early-career only  
- Human apply on company sites  
- No LinkedIn Easy Apply bots  
- Casual Gen Z copy (matches the repo voice)

---

built for the “40 apps this weekend” sprint, not mid-career LinkedIn homework.
