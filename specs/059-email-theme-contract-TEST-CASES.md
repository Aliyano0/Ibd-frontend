# 059 — Test cases: email theme contract

Automated: `tests/unit/email-theme.test.ts`.

| # | Case | Result |
|---|---|---|
| 1 | Each of the 12 shared colours is the value in `app/globals.css` | ✅ |
| 2 | The two fonts are the ones the root layout loads | ✅ |
| 3 | Name, address, hours, phone, email and WhatsApp number match `lib/business.ts` and `lib/whatsapp.ts` | ✅ |
| 4 | Facebook and Instagram links match the footer; the delivery line matches the banner | ✅ |
