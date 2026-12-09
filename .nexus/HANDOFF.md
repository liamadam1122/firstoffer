# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

Center the home hero in the remaining viewport under the brand header on phone (~390×844). Keep account setup with a normal ~20–32px top inset. Refresh walkthrough footage.

## Done

- Home uses `AppShell flush` + `.hero-stage` `justify-center` so the hero fills and centers below the header (not jammed, not low).
- Account path unchanged: ~24px inset, form stays top-aligned.
- Phone check: ~256px above / ~261px below the home block under the header.
- Walkthrough re-recorded (~47s): `walkthrough.mp4`, stills `walkthrough-home-center.png` and `walkthrough-account-inset.png`.

## Check

Open `/` at ~390×844: hero block sits in the true middle of the space under the brand bar. Open `/account`: title ~20–32px under the header. Walkthrough shows home → account → jobs → note → saved → feedback → home.

## Next

Merge the home-center PR when CI is green. Optional later polish: pipe/spam titles, letter voice, hobby echo, flat scores.
