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

Spain, the UK and the US get real job ads only once at least one of these keys is set.

## Why not Instagram, Facebook or X?

Their terms forbid scraping, and none of them has a public API to search posts by
place: Meta shut down Facebook Jobs, Instagram's hashtag search needs Meta app review
and has no location, and X search is a paid API. Most real "we're hiring" posts from
shops also land on the boards above.

## How the deck is ordered

`src/lib/rank.ts`: the same job from two boards is shown once (the richest copy);
real ads outrank "may be hiring" places; fresh, complete ads (pay, hours, address) rise;
and one employer can't fill the top of the deck. On the device this is added to the
personal fit score (`src/lib/score.ts`, `src/lib/taste.ts`).

Test hooks: `ARBEITSAGENTUR_API_BASE`, `JOBTECH_API_BASE`, `JOOBLE_API_BASE`,
`REED_API_BASE`, `GEOCODE_BASE`, `REVERSE_GEOCODE_BASE` point the feeds at a mock server.
