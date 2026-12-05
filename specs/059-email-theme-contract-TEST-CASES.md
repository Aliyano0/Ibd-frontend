# 059 — Test cases: email theme contract

Automated: `tests/unit/email-theme.test.ts`.

| # | Case | Result |
|---|---|---|
| 1 | Each of the 12 shared colours is the value in `app/globals.css` | ✅ |
| 2 | The two fonts are the ones the root layout loads | ✅ |
| 3 | Name, address, hours, phone, email and WhatsApp number match `lib/business.ts` and `lib/whatsapp.ts` | ✅ |
| 4 | Facebook and Instagram links match the footer | ✅ |

## Links from emails (2026-12-05)

| # | Case | Status |
|---|---|---|
| L1 | Every page the emails link to exists and reads its link parameter (`email-links.test.ts`) | ✅ |
| L2 | `/about#contact` lands on the contact section at 375 px, below the header | ✅ |
| L3 | Each email link followed in a browser against a local backend (backend 062 test cases 26–33) | ✅ |

## Admin order links (2026-12-05)

| # | Case | Status |
|---|---|---|
| A1 | `?order=` opens the order, expanded and searched, at 375 and 1280 px | ✅ |
| A2 | An order older than the newest 100 is fetched and opened | ✅ |
| A3 | Signed out: login, then the same order; a customer is sent away; a moderator may open it | ✅ |
| A4 | `/admin/orders/<id>` redirects; `/admin/orders/new` does not | ✅ |
| A5 | A path-like value is ignored; an unknown order shows "No orders found"; clearing the search restores the list | ✅ |
| A6 | Unit: `admin-order-link.test.ts`, `email-links.test.ts` | ✅ |

## After the sample review (2026-12-05)

| # | Case | Status |
|---|---|---|
| R1 | Shop-taken order, payment rejected: no upload button, WhatsApp link names the order (375, 768, 1280 px, no sideways scroll) | ✅ |
| R2 | Website order, payment rejected: upload button and window as before (same widths) | ✅ |
| R3 | `public/ibd-logo-email.png` exists, 696 × 216 with transparency (`email-links.test.ts`) | ✅ |
| R4 | The logo picture opens on the live site | after deploy |
| R5 | "Contact Support" address on the account page | type check only |
