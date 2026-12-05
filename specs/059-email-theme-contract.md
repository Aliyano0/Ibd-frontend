# 059 — The email theme stays in step with the site

**Status:** built 2026-12-05 on `feat/email-rework`. Backend spec: `ibd-backend/specs/062-email-sending-rework.md` §4.2.

The shop's emails (backend) copy the storefront's colours, fonts, shop details and social links. The
shared values live in the backend's `src/services/email/email-theme.json`; the storefront keeps a byte-for-byte copy
in `tests/fixtures/email-theme.json`, the same method as the signing vectors.

`tests/unit/email-theme.test.ts` fails when the site and the copy disagree: `app/globals.css` colours, the fonts in
`app/layout.tsx`, `lib/business.ts`, the WhatsApp number and the social links in `components/Footer.tsx`. Emails have
no delivery bar (owner, 2026-12-05).

**When it fails:** change the theme in the backend, copy the file here, and deploy the backend.

No page changes. The test cannot see a change made only in the backend's file: copy it whenever it is edited.

## Links from emails (2026-12-05, backend spec 062 phase 3)

Emails keep their addresses for as long as they sit in an inbox. `tests/unit/email-links.test.ts` checks that every
page an email links to exists and still reads its link parameter (`token`, `orderNumber`, `resume`).

The footer's "Contact us" (website and emails) points at `/about#contact`, which had no target: the About page's
contact section now has that id, with room above it for the header.

## Order links from the shop's own emails (2026-12-05, backend spec 062 phase 4)

The new-order notices linked to `/admin/orders/<id>`, a page that never existed. They now link to
`/admin/orders?order=<id>`:

- the order list opens that order (expanded, with its number in the search box), fetching it when it is older than the
  100 the list loads;
- the value is used only if it looks like an order id or number (`lib/adminOrderLink.ts`), as it goes into a request
  path;
- `next.config.ts` redirects `/admin/orders/<id>` there (not `/admin/orders/new`), so notices already in the inbox work;
- login, staff and moderator rules of the admin area apply unchanged.

## After the owner's review of the sample emails (2026-12-05, backend spec 062 §10)

- Emails show `public/ibd-logo-main.png` in a navy header, so it must not be moved or removed. A rounded-plate copy
  was built and then dropped: the owner keeps this logo for now and will supply a navy-background one on Cloudinary.
- Order tracking: when the answer says `receiptUploadAllowed: false` (an order the shop took itself), a rejected payment
  offers "Message us on WhatsApp", naming the order, instead of "Upload New Receipt". Without the field (an older
  backend) the button shows as before, so either side can be deployed first.
- Account page: "Contact Support" on a rejected payment now writes to the shop's address (`STORE.email`), not
  `support@ibd.com`.
