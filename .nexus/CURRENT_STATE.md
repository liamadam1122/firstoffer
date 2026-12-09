# Current state

Updated: 9 Dec 2026, Europe/Madrid

## Working

FirstOffer is live at https://firstoffer.apps.grok.bot (private). Fixing swipe search: free was wrongly capped to 25 km so city+100 km looked empty.

- `/api/jobs` uses the account distance (up to paid max); free still gets only FREE_BROWSE_CARDS.
- `/api/nearby` keeps the free radius clamp.
- Server paid checks, fail-closed billing sync, rate-limited email find remain.

## Pending

- Ship radius fix + republish when confirm/dialog allows.
- Optional polish leftovers (pipe-spam titles, stiff letter voice).

## Blocked

Nothing.
