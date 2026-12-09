# Current state

Updated: 9 Dec 2026, Europe/Madrid

The home screen has one logo and a welcome line. The deck shows their name and the city they typed. Fit uses baking, babysitting, and the words on the posting. How close follows how much of their distance is left. Pay stamps keep up to, average, an hour, and a year. A Chicago zone is that zone’s figure. Send stays above the bottom bar. Saved cannot be marked offer until a note was sent. The note page uses what they wrote. A sample resume is not offered.

## Working

FirstOffer is a first-job swipe app on this branch.

- Home says these are first jobs near you. The form is one question per page: name, a photo for the note, what they like doing, what they’ve done, how far they can travel for a job, and where they are. How far is a number plus miles or kilometers. A second click on next does not skip the photo. Back while the city is saving cancels the save.
- A typed answer that states years is used in the note in their own words. The line under hobbies is built from the words they typed. Two hobbies both stay. “I hate cooking” stays a dislike. Slurs and swears are removed, including letters spelled with spaces. The notice is: “I took that word out. Leave it out, then you can keep going.” Next stays disabled until the text is clean.
- The deck is paid in-person floor first jobs within the distance they set: barista, server, cashier, supermarket, shop, kitchen, and the same kind of role. Software internships, office internships, and CDL jobs are left out. Those tech boards are not fetched. A posting with no public place is left out. Remote and online-only roles are left out. A city-center-only pin is left out.
- A mile count is shown only when the posting’s place is not just the city center. Pay shows the figure for that place, and keeps up to, average, and the unit. A zone that is not this city is not blended in. Commission is not shown as the wage.
- The number on the card does not rise above how well the job fits. What’s in the score opens how it fits, pay, and how close. “They asked for help” shows only when the post says that.
- Each card has write a note. The letter is a formal application draft: related hobbies and experience only, bracket blanks for phone, availability, and reason when those are not already known, and Open in your email via mailto. Their email is filled from the stored account address after they type it once (and phone or hours from a prior note when those were filled). The copy does not boast about senders.
- Stripe weekly is $4 and monthly is $12 after the free cards. Other amounts are rejected. With no keys, checkout and cancel say Stripe isn’t connected and do not mark a charge paid.

## Nexus

Cursor-only setup is in place.

## Pending

Stripe still needs Liam’s keys in `.env.local` before a real charge can happen.

## Blocked

Nothing.
