# Current state

Updated: 8 Dec 2026, Europe/Madrid

## Working

FirstOffer is a first-job swipe app on `main`.

- The form is one question per page: name, a photo, hobbies if they relate to the job, what they’ve done, how far, and city. The city page asks for live location. Answers are typed. Next opens the next question.
- A typed answer that states years of practice gets one short line, and the line follows the hobby. Cooking, sports, music, and anything else each have their own. Slurs and swearing are removed from the field. The notice is: “This language isn’t allowed. It was removed. Change the text to continue.” Next stays disabled until the text is clean.
- The deck is paid in-person first jobs and internships. New York and Amsterdam both return cards. Remote and online-only roles are left out.
- Each card shows a score out of 10. Scores opens fit, pay, and distance, also out of 10. A help-wanted posting, or one that asked for help, gets one short line. A normal posting does not.
- Card order follows that score.
- Each card has Want this one?. If that job already has an email here, the button says Already want this one?. The letter is short, from the name, photo, hobbies, what they’ve done, how far, and city. The picture on that email is the photo they uploaded. They can edit the letter. Send looks up a public address on the posting or the company site. If none is public, or the mail server does not accept the letter, the screen says so and it is not marked sent.
- A card shows the pay figure only when the posting states one, and the hours or length the posting states. Minutes show only when both coordinates exist.
- Stripe weekly is $4 and monthly is $12 after the free cards. Other amounts are rejected. With no keys, checkout and cancel say Stripe isn’t connected and do not mark a charge paid.
- The form keeps a draft if the tab closes before save. Two tabs: the last save is the profile that stays.
- Look is newsprint, black ink, and a highlighter stamp. Swipe is the main screen.

## Nexus

Cursor-only setup is in place. DeepAI chat accepted the walkthrough file without an account and did not read it, so this pass did not change the product from that reply.

## Pending

Stripe still needs Liam’s keys in `.env.local` before a real charge can happen.

## Blocked

Nothing.
