# Handoff

Updated: 7 Dec 2026, Europe/Madrid

## Objective

Liam works in Cursor: plan, one slice, explain why, review on high-risk changes, models already in the Cursor plan. This pass only added that setup. The next prompt is the work.

## Done this pass

- `.cursor/rules/nexus-core.mdc` (always on)
- `/nexus-plan`, `/nexus-run`, `/nexus-review`, `/nexus-resume`
- `.nexus/CURRENT_STATE.md` and this file

No DeepAI Code, no extra apps, no API keys, no billing changes, no paid calls. No UI edits.

## Left as-is

Some screens still boast about honesty (`honesty first`, `real openings`, `we don't invent…`, `pay not stated`). The rule forbids that pattern. This pass did not restyle them. Do not copy those lines into new UI.

Stripe and Adzuna still need Liam's own keys in `.env.local` when he wants live pay and live nearby.

## Next

Ask which slice to build, then `/nexus-plan`. Do not write feature code until that plan is accepted. High-risk slices wait for Liam's review.

## Check

App code was not changed, so no build or browser pass was run.
