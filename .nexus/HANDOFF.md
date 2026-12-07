# Handoff

Updated: 7 Dec 2026, Europe/Madrid

## Objective

One slice: the form is one typed question per page, the email uses those answers, and the card score reads out of 10.

## Why this size

The form, the email, and the number on the card are one path. The email still has to be written from what they typed, and the card still has to show that number.

## Done this pass

- Questions, in order: name, a photo, hobbies if they relate to the job, what they’ve done, how far, city. Next opens the next question. The city page asks for live location. There are no answer chips.
- Years of practice can add one line: “nice, that’s a lot of practice.” Slurs and swearing stay out of the profile.
- The email uses the name, the photo, the hobbies, and the other text. The screen lists fields that are still empty.
- The card number is out of 10, as in 7/10. Fit, pay, and distance in Scores are out of 10 too.
- The line under the deck title is gone.

## Check

Against the dev server on http://127.0.0.1:3000. Each form page, a blocked slur, a blocked swear, and the email.

## Left as-is

Stripe keys still belong in `.env.local` when Liam wants a live charge. DeepAI Code is not signed in on this machine, so this pass did not run it.

## Next

The next slice waits for the next prompt.
