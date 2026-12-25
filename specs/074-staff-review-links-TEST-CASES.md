# 074 — Test cases: review links made by staff

## 1. Unit and component tests — ✅ 2026-12-25 (full suite 1611/1611)
- `tests/unit/review-links.test.ts`: message (name, no name, order or purchase, Pakistan date), phone formats, source labels,
  the phone number is never part of what is sent.
- `tests/components/admin/ReviewLinks.test.tsx`: every state of the order block, WhatsApp and copy, no phone, asking before
  replacing or cancelling, refunded, no answer; quick link form checks, hidden and repeated products, list and cancel.
- `tests/components/review/ReviewPageClient.test.tsx`: no star chosen, short comment, wording for a quick link.
- `ManualItemPickerRace.test.tsx` passes unchanged after the product search moved.

## 2. Browser — ✅ 2026-12-25
Production build, real backend, throwaway local database, no email, Cloudinary or Meta. WhatsApp was never opened: its
address was read from the button.

| # | Case | Width | Result |
|---|---|---|---|
| B1 | A moderator opens a delivered WhatsApp order without an email and makes a link; name, number, link and date in the message | 375 | ✅ |
| B2 | Copy link | 375 | ✅ |
| B3 | Customer, signed out: no star chosen, asked for one, review sent; nothing sent to Meta | 375 | ✅ |
| B4 | Preview data: shop name and "Write a review", no name, product or code | | ✅ |
| B5 | A new link after asking; the old one is refused; "1 of 2 reviewed" | 375 | ✅ |
| B6 | Cancelled link is refused | 375 | ✅ |
| B7 | A moderator is sent away from `/admin/reviews` | 375 | ✅ |
| B8 | Admin: source on the approval card; quick link; hidden product not offered; phone number in no request | 1440 | ✅ |
| B9 | Quick link review: "How was your purchase, Hina?" | 768 | ✅ |
| B10 | Both reviews approved: on the product page with the "Verified" badge | 375 | ✅ |
| B11 | Links tab without sideways scroll | 375, 768 | ✅ |
| B12 | Refund: the link stops, a new one is refused | 375 | ✅ |
| B13 | Manual order form: search and add as before | 1440 | ✅ |

The order was entered and marked delivered through the API, not by pressing the buttons.

## 3. After the release (owner)
| # | Check | Result |
|---|---|---|
| R1 | Make a link for a real delivered order on a phone, press "Open WhatsApp", send it to yourself: message and preview | |
| R2 | Open it, then cancel it from the order | |
