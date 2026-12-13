# Job sources

firstoffer only shows real postings from official job boards and APIs, plus nearby
places from OpenStreetMap clearly labeled "may be hiring". Nothing is scraped.

Check what's switched on: `https://firstoffer.vercel.app/api/sources` (yes/no only, never a key).

## Always on (no key)

| Feed | Covers |
| --- | --- |
| Bundesagentur für Arbeit (Jobbörse) | Germany, every ad pinned on the map |
| Arbetsförmedlingen Platsbanken (JobTech API) | Sweden |
| Craigslist jobs | US, Canada |
| Greenhouse / SmartRecruiters employer boards | where those employers hire |
| OpenStreetMap | everywhere: cafés, shops and bars that may hire |

## Free keys (add in Vercel → Settings → Environment Variables, then redeploy)

| Feed | Covers | Get a key | Env vars |
| --- | --- | --- | --- |
| Adzuna | UK, US, CA, BR, MX, DE, FR, ES, IT, NL, AT, BE, CH, PL | developer.adzuna.com (free sign-up) | `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` |
| Careerjet | Europe and the Americas (30+ countries) | careerjet.com/partners (free) | `CAREERJET_API_KEY` |
| Jooble | Europe and the Americas | jooble.org/api/about, one key per country site (es.jooble.org, uk.jooble.org…) | `JOOBLE_API_KEYS="es:KEY,gb:KEY,us:KEY"` (or `JOOBLE_API_KEY` for all) |
| Reed | UK | reed.co.uk/developers/jobseeker | `REED_API_KEY` |
| Meta Ad Library ("we're hiring" ads on Instagram and Facebook) | EU + UK | see below | `META_AD_LIBRARY_TOKEN` |

Spain, the UK and the US get real job ads only once at least one of these keys is set.

## Instagram and Facebook hiring ads (Meta Ad Library)

Under the EU Digital Services Act, Meta publishes every ad shown in the EU in its
Ad Library and lets you search it by words and country through an official API.
We search phrases like "estamos contratando" / "we're hiring" in your country,
keep ads that name a first job (camarero, cashier…) and target your city, and link
each card to Meta's public Ad Library page for that ad. Ads aimed at a whole
country are skipped (not "near you").

Setup (once, by the account owner):
1. Confirm your identity at facebook.com/ID (government ID; can take a few days).
2. developers.facebook.com → My Apps → Create app (any type).
3. Graph API Explorer → pick the app → Generate Access Token. Then open the Access
   Token Debugger and press "Extend Access Token" (lasts ~60 days).
4. Vercel → Environment Variables → `META_AD_LIBRARY_TOKEN` = that token → redeploy.
5. Every ~60 days, repeat step 3 and paste the new token.

## Why not scrape Instagram, Facebook or X posts?

Their terms forbid scraping, and none of them has a public API to search normal
posts by place (X search is a paid API with no place filter). Paid ads are the
exception above, because Meta is required to publish them.

## How the deck is ordered

`src/lib/rank.ts`: the same job from two boards is shown once (the richest copy);
real ads outrank "may be hiring" places; fresh, complete ads (pay, hours, address) rise;
and one employer can't fill the top of the deck. On the device this is added to the
personal fit score (`src/lib/score.ts`, `src/lib/taste.ts`).

Test hooks: `ARBEITSAGENTUR_API_BASE`, `JOBTECH_API_BASE`, `JOOBLE_API_BASE`,
`REED_API_BASE`, `GEOCODE_BASE`, `REVERSE_GEOCODE_BASE` point the feeds at a mock server.
