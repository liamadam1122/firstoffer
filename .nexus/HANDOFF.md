# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Stop empty decks in small towns (Son Carrió / Manacor and worldwide) by scanning nearby first-job places from free OSM data, with an honest no-public-help-wanted disclaimer.

## Done

- `loadLocalPlaces` via Nominatim (cafes, restaurants, bars, fast food, supermarket, bakery).
- Wired into `loadFirstJobs` when posted jobs are thin (&lt; 8).
- Card + note disclaimer; “open the map” for local places.
- Checks at 100 km: Son Carrió, Manacor, Clifden, Banff, Kotor, Nakuru, Queenstown NZ, Arosa — all returned local cards.

## Check

`GET /api/jobs?city=Manacor&distance=100&unit=km` returns localPlace cards with disclaimer. Same for other small cities.

## Next

PR → merge → publish-app.
