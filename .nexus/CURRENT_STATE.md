# Current state

Updated: 9 Dec 2026, Europe/Madrid

## Working

FirstOffer is a first-job swipe app on this branch.

- Home says these are first jobs near you. The form is one question per page: name, a photo for the note, what they like doing, what they’ve done, how far they can travel for a job, and where they are. How far is a number plus miles or kilometers. A second click on next does not skip the photo. Back while the city is saving cancels the save.
- A typed answer that states years is used in the note in their own words. The form does not comment on the hobby. Slurs and swears are removed, including letters spelled with spaces. The notice is: “I took that word out. Leave it out, then you can keep going.” Next stays disabled until the text is clean.
- The deck is paid in-person first jobs a teen can walk into — supermarket, barista, server, shop floor, light kitchen, busser, cashier, and similar — within the distance they set. A bare “intern” or “new grad” title is not enough. CDL trucking, software/engineering, internal audit, capital markets, product management, inside sales, and car delivery ads are left out. Help-wanted posts use the same check. Remote and online-only roles are left out. A posting with no public place, or only a city-center pin, is left out.
- A mile count is shown only when the posting’s place is not just the city center. Pay shows only when the posting states a figure for that place, with the unit. A zone that is not this city is not blended in. “Up to” and commission are not shown as the wage.
- The number on the card does not rise above how well the job fits. What’s in the score opens how it fits, pay, and how close. “They asked for help” shows only when the post says that.
- Each card has write a note. The letter is a formal application. Only experience that fits that job goes in (soccer stays out of a barista letter). Bracket blanks mark phone, availability, and a short reason. A checklist above the draft shows what to fill. They add their own email under “from your account.” Open in your email opens their mail app so the letter sends from their signed-in account, not a random server. A public “to” address is looked up on the posting or company site when one is published.
- Stripe weekly is $4 and monthly is $12 after the free cards. Other amounts are rejected. With no keys, checkout and cancel say Stripe isn’t connected and do not mark a charge paid.
- Saved fallbacks are Blank Street barista and Coolblue shop / bike / retail learning roles only.

## Nexus

Cursor-only setup is in place.

## Pending

Stripe still needs Liam’s keys in `.env.local` before a real charge can happen.

## Blocked

Nothing.
