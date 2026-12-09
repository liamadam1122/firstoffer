# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Stop “nothing close enough” when the user sets city + 100 km: swipe search must honor account distance.

## Done

- `/api/jobs` honors account distance (up to paid max); free still gets only FREE_BROWSE_CARDS.
- Fixed missing lat/lng becoming `0,0` (`Number(null)`), which made city-only search empty.
- `/api/nearby` still uses FREE_NEARBY_RADIUS_KM for the nearby preview entitlement.
- Google Maps AI shop crawl deferred (needs paid Maps keys; against Nexus paid-call rule).

## Check

`npm run build`. `GET /api/jobs?city=Amsterdam&distance=100&unit=km` returns jobs without lat/lng.

## Next

Push, merge, publish-app from main.
