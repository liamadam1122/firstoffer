# Current state

Updated: 8 Dec 2026, Europe/Madrid

## Working

FirstOffer is a first-job swipe app on `main`.

- The form is one question per page: name, a photo, hobbies if they relate to the job, what they’ve done, how far, and where they are. How far is a number plus miles or kilometers. They pick the unit. The city page asks for live location, and that pin is what the deck uses.
- A hobby answer gets one short line built from the hobbies they actually wrote. Two hobbies both stay. “I hate cooking” stays a dislike. Slurs and swearing are removed from the field. The notice is: “That language isn’t allowed. I removed it. Change the text to continue.” Next stays disabled until the text is clean.
- The deck is in-person first jobs: barista, server, cashier, supermarket, shop floor, and the same kind of work. Tech internships, office internships, and truck driving are left out. A posting with no public place is left out. Remote and online-only roles are left out. Pay shows only when the posting states it.
- Public help-wanted posts are included in that same distance when a public board will actually serve them. Facebook and Instagram don’t, so they are skipped. The posts that do come through are the ones the page returned, with the place the post named.
- Each card shows a score out of 10. What’s in the score opens fit, pay, and how close, also out of 10. A help-wanted post gets one short line. A normal posting does not.
- Card order follows that score.
- Each card has I want this. If that job already has an email here, the button says I’m already on this. The letter is a short note from the name, photo, hobbies, what they’ve done, how far, and city. The picture on that email is the photo they uploaded. They can edit the letter. Send looks up a public address on the posting or the company site. If none is public, or the mail server does not accept the letter, the screen says so and it is not marked sent.
- Stripe weekly is $4 and monthly is $12 after the free cards. Other amounts are rejected. With no keys, checkout and cancel say Stripe isn’t connected and do not mark a charge paid.
- The form keeps a draft if the tab closes before save. Two tabs: the last save is the profile that stays.
- Look is newsprint, black ink, and a highlighter stamp. Swipe is the main screen.

## Nexus

Cursor-only setup is in place. Duck.ai accepted the screenshots, then its chat was unavailable. Gemini kept the images on the spinner and never answered. The letter was tightened from what those screens showed: the role name, not the whole posting line, and a note that sounds like them.

## Pending

Stripe still needs Liam’s keys in `.env.local` before a real charge can happen.

## Blocked

Nothing.
