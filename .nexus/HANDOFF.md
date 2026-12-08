# Handoff

Updated: 8 Dec 2026, Europe/Madrid

## Objective

One slice: the practice line follows the hobby, a slur or swear is removed and named in a firm notice, and the email uses the uploaded photo plus a draft from the name, hobbies, and what they’ve done.

## Why this size

Those three sit on one path. The line is about the hobby they just typed, the notice is about that same answer, and the email is written from those answers.

## Done this pass

- Years of practice still add one short line, and only then. Cooking: “nice, that much time in the kitchen.” Sports: “nice, that’s years of showing up.” Music: “nice, that’s a long stretch of playing.” Anything else: “nice, that’s real time put in.”
- A slur or swear is taken out of the field. The notice reads: “This language isn’t allowed. It was removed. Change the text to continue.” Next stays disabled until the text is clean.
- The email shows the uploaded photo. The draft names the person, the job from the posting, the hobby, and what they’ve done. The screen still lists fields that are empty. Pay, employers, and jobs are not invented.

## Check

Against the dev server on http://127.0.0.1:3000. Cooking, soccer, piano, and reading each show their own line. A slur and a swear show the new notice, an empty field, and a disabled next. The email shows the uploaded photo, the fuller draft, and “Still empty: how far.” when that answer was skipped.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge. DeepAI chat did not read the walkthrough, so nothing in the product changed because of that reply.

## Next

The next slice waits for the next prompt.
