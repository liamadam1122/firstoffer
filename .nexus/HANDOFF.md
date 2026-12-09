# Handoff

Updated: 9 Dec 2026, Europe/Madrid

## Objective

One slice on the footage combine (#12 + #13): auto-fill their email on the note screen, drop the “not a random sender” line, keep mailto.

## Why this size

Liam’s email screenshots showed empty “from your account”, a separate email blank, and honesty copy. The fix is one screen’s memory and wording — not a new send path.

## Done this pass

- Branch from `cursor/footage-pr12-pr13-b965` (PR #14). #12 and #13 stayed dirty against main.
- Store email once under the profile; reuse it in “from your account” and the letter `Email:` line.
- Reuse phone and hours from a prior note body when present; reason stays a blank per job.
- Remove “not a random sender” / similar boast copy on the email screen.
- Keep Open in your email via `mailto:`.

## Check

Open a note with a stored email: from field and letter show that address, no separate email blank, no “not a random sender” line. Type an email once, open a second note: same address. mailto still opens.

## Left as-is

Stripe keys still belong in `.env.local`. Job-specific reason blank stays. No paid email API.

## Next

Screenshots at `media/firstoffer/latest/letter.png` and `send.png`. Merge when checks pass.
