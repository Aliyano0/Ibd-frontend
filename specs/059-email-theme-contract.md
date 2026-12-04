# 059 — The email theme stays in step with the site

**Status:** built 2026-12-05 on `feat/email-rework`. Backend spec: `ibd-backend/specs/062-email-sending-rework.md` §4.2.

The shop's emails (backend) copy the storefront's colours, fonts, shop details, social links and delivery line. The
shared values live in the backend's `src/services/email/email-theme.json`; the storefront keeps a byte-for-byte copy
in `tests/fixtures/email-theme.json`, the same method as the signing vectors.

`tests/unit/email-theme.test.ts` fails when the site and the copy disagree: `app/globals.css` colours, the fonts in
`app/layout.tsx`, `lib/business.ts`, the WhatsApp number, the social links in `components/Footer.tsx` and the line in
`components/AnnouncementBanner.tsx`.

**When it fails:** change the theme in the backend, copy the file here, and deploy the backend.

No page changes. The test cannot see a change made only in the backend's file: copy it whenever it is edited.
