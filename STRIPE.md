# Stripe setup (firstoffer)

> **Off for now (2026-12-12):** firstoffer is free for everyone. All of this only applies with `NEXT_PUBLIC_PAYWALL=on`.

One plan: **€5 / month**, paid-only. The plan belongs to the signed-in account (see AUTH.md).
Never paste keys in chat, issues or code. They go only into Vercel env vars, marked **Sensitive**.

## How it works

- **Checkout** (Stripe-hosted, `mode: subscription`) sells the plan. Stripe handles 3-D Secure / SCA, Apple Pay, Google Pay and Link. We never pass `payment_method_types`, so the methods switched on in the Dashboard show automatically.
- **Who has paid** is always read from Stripe: the Stripe customer tagged `firebase_uid` and its live subscription (active, trialing, or past_due while Stripe retries the card). No database.
- **Cancel** in the app stops renewal at the end of the paid month (`cancel_at_period_end`); access stays until then.
- **Card & invoices / Keep my plan** opens the Stripe **customer portal** for the account's own customer.
- **Webhook** `/api/billing/webhook`: refreshes the plan cache, and protects the account:
  a dispute stops the subscription; an early fraud warning refunds the charge and stops the subscription.

## What Stripe takes from €5 (Spanish account, EU customer, `managed` mode)

| | |
| --- | --- |
| VAT inside the €5 (Spain 21%; other EU countries similar) | about €0.87, paid to the tax office by Stripe |
| Card fee, standard European card: 1.5% + €0.25 | €0.33 |
| Stripe Billing (subscriptions): 0.7% | €0.04 |
| Managed Payments: 3.5% | €0.18 |
| **You keep** | **about €3.60** |

UK cards cost 2.5% + €0.25 and cards from outside Europe cost more. Sources: [Stripe pricing (Spain)](https://stripe.com/en-es/pricing),
[Billing pricing](https://stripe.com/en-es/billing/pricing), [Managed Payments pricing](https://support.stripe.com/questions/managed-payments-pricing).

## Tax: pick one (`STRIPE_TAX_MODE`)

| | `managed` (recommended) | `automatic` |
| --- | --- | --- |
| What it is | Stripe **Managed Payments**: Stripe (via Link) is the merchant of record | **Stripe Tax**: you are the seller, Stripe calculates |
| VAT / sales tax | Stripe calculates, collects, files and pays it in 80+ countries | Only collected where *you* added a registration; you file the returns (Spain + EU OSS + UK + others) |
| Cost | 3.5% on top of normal card fees (about €0.18 on €5) | Stripe Tax fee per transaction, plus your own filing work |
| Extras | Local currency at checkout, disputes and refunds handled by Stripe | |
| Needs | Approval in Dashboard > Settings > Managed Payments, and an eligible product tax code | Head office address + registrations in Dashboard > Tax |

Spain is a supported country for Managed Payments, and a subscription web app counts as an eligible digital product.
For a one-person business selling €5 subscriptions to consumers across Europe, the UK and the Americas,
`managed` saves registering and filing VAT in every country. Your own income tax is still yours to declare:
ask a gestor/tax advisor about registering the activity in Spain.

Unset or anything else = no tax handling (fine for test mode).

## Steps (do them in test mode / a sandbox first)

1. **Product + Price.** Dashboard > Product catalog > Add product "firstoffer". Recurring, **€5.00 EUR, monthly**.
   - Tax behavior: **Include tax in price** (EU prices for consumers must include VAT, so €5 is what people pay).
   - Product tax code: choose from Stripe's list ([tax codes](https://docs.stripe.com/tax/tax-codes)). Candidates for this app:
     `txcd_10103000` Software as a service, personal use, or `txcd_10701401` Website information services, personal use.
     Both are eligible for Managed Payments. Confirm the choice with your tax advisor.
   - Copy the Price id (`price_...`).
2. **Customer portal.** Settings > Billing > Customer portal: allow updating payment methods, viewing invoices, and canceling (at end of period). **Save** it once (in test mode too), or the portal button errors.
3. **Emails / SCA.** Settings > Billing > Subscriptions and emails: turn on emails for failed payments and for payments that need 3-D Secure confirmation, and Smart Retries.
4. **Webhook.** Developers > Webhooks > Add endpoint `https://firstoffer.vercel.app/api/billing/webhook` with exactly these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`,
   `charge.dispute.created`, `radar.early_fraud_warning.created`. Copy the signing secret (`whsec_...`).
5. **Restricted key** (not the full `sk_` key). Developers > API keys > Create restricted key with:
   Customers *write*, Checkout Sessions *write*, Subscriptions *write*, Prices *read*, Customer portal *write*,
   Charges *read*, Refunds *write*, Invoices *read*. Everything else none.
6. **Vercel** > Project > Settings > Environment Variables (Production; mark secrets Sensitive):

   | Name | Value |
   | --- | --- |
   | `STRIPE_SECRET_KEY` | the restricted key (`rk_test_...` first, `rk_live_...` later) |
   | `STRIPE_PRICE_MONTHLY` | `price_...` from step 1 |
   | `STRIPE_WEBHOOK_SECRET` | `whsec_...` from step 4 |
   | `STRIPE_TAX_MODE` | `managed` once approved (or `automatic`) |
   | `APP_URL` | `https://firstoffer.vercel.app` |
   | `NEXT_PUBLIC_PLAN_CURRENCY` | leave empty for EUR (`usd` only if the Price is in USD) |

   Redeploy after changing env vars.
7. **Test** with card `4242 4242 4242 4242` (any future date, any CVC), and `4000 0027 6000 3184` for a 3-D Secure card.
   Check: plan unlocks, "Card & invoices" opens the portal, Cancel shows "Open until …", "Keep my plan" undoes it.
8. **Go live:** repeat steps 1–5 in live mode (test objects don't copy over), swap the three Stripe env vars for the live ones, redeploy.

## Not used: Stripe Connect

Connect is for platforms that pay out to *other* sellers (marketplaces). firstoffer has one seller, so it isn't needed.
Revisit only if the app ever pays money out to other people (for example employers or creators).
