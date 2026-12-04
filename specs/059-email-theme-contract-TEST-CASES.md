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
