# Current state

Updated: 9 Dec 2026, Europe/Madrid

## Working

FirstOffer UX rebuild is on `main`. Release blocked once by security review; fixes in progress on `cursor/billing-email-security-884e`.

- Home hero fills the space under the brand header and centers there (`flush` shell + `justify-center`).
- Billing status/cancel require matching `clientRef` (one browser owns one paid plan).
- Unused `/api/email/send` SMTP relay removed.

## Pending

- Publish FirstOffer after security fixes land and Liam confirms the publish dialog.
- Optional polish leftovers (pipe-spam titles, stiff letter voice) left for a later slice.

## Blocked

Nothing once the security branch is published.
