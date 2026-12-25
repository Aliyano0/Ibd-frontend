# 074 — Review links made by staff: admin screens and review page

Backend side: `ibd-backend/specs/072-staff-review-links.md` (decisions, rules, API) · Progress: [074-Progress.md](./074-Progress.md)
Builds on: [053-review-links.md](./053-review-links.md)
Status: **built and tested 2026-12-25, not released.** Tests: [074-staff-review-links-TEST-CASES.md](./074-staff-review-links-TEST-CASES.md) Number 073 is taken by the pictures work on `perf/cloudinary-direct-images`.

## 1. What changes for whom
- **Staff:** on a delivered order, "Create review link", then "Open WhatsApp" with the message ready, or "Copy link".
- **Admins:** a new "Links" tab on `/admin/reviews`: make a quick link for a sale that was never entered, see which links
  were used, and cancel one.
- **Customers:** the same review page as from the email. No star rating is chosen in advance any more.

## 2. Today, checked in the code on 2026-12-25
- `/review/[token]` works signed out and is not indexed. Its token is kept out of Sentry (`scrubReviewToken`).
- The Meta Pixel ran on this page and sent its address, token included, to Meta. Fixed on 2026-12-25 for every page whose
  address holds a private code (071 D10); the review page needs nothing more.
- The page starts every form at **5 stars**, so a customer who only presses the button gives five.
- The order panel in `app/admin/orders/page.tsx` has "WhatsApp customer" (`AddressActions`, `whatsAppDigits`).
- `/admin/reviews` is for admins only; moderators work in the orders.
- `ItemPicker` (manual orders) also handles prices, stock and gift wrap. Quick links need only its search.

## 3. Order panel
A "Review link" block, shown only for a `DELIVERED` order. It reads the state when the panel is opened, not for every
order in the list.

| State | Shown |
|---|---|
| `NONE` | "Create review link" |
| `EMAIL_WAITING` | "A review email is planned. A link made here replaces it." and the button |
| `ACTIVE` | "Made by Sara on 25 December, works until 24 January · 1 of 3 reviewed", "Make a new link", "Cancel link" |
| `DONE` | "Every item is reviewed" |
| `EXPIRED`, `CANCELLED` | The reason, and "Make a new link" |

After creating, the block shows the link with **"Open WhatsApp"** and **"Copy link"**, and says that it is shown only now.
"Make a new link" asks first, because the link already sent stops working.

**Two presses, on purpose.** Phones block a new window or a copy that starts after waiting for the server. So the first
press makes the link and the second one, on a real link, opens WhatsApp.

Without a phone number on the order, only "Copy link" is shown. A refunded order shows why it cannot be reviewed.

## 4. Message
> Assalam o Alaikum Sara, thank you for shopping at Iqbal Book Depot. We would love to know what you think of your order.
> You can leave a review here: https://iqbalbookdepot.com/review/…
> The link works until 24 January.

Staff can change it in WhatsApp before sending. The date is the Pakistan date. One helper makes the text for both parts.

## 5. "Links" tab on `/admin/reviews`
**Quick link form:** customer's name, phone (optional), and a product search with chosen products as removable rows, at
most 20. The phone is used in the browser to open WhatsApp and is not sent to our server; the field says so. A line above
the form says: "Only for sales that really took place. These reviews are marked as verified purchases."

**List:** name, products, made by, date, state and "1 of 3 reviewed", with "Cancel" (asks first). Order links show the
order number and lead to the order. Loading, empty and error states with "Try again".

**Approval cards** say where a review came from, for example "Quick link by Aliyan", so the admin can judge it.

The product search moves out of `ItemPicker` into its own component used by both; the manual order form must look and work
as before.

## 6. Review page
- No star is chosen at the start. Sending without one says "Please choose a star rating" and moves to the stars. This
  applies to emailed links too.
- "How was your order" becomes "How was your purchase" for a quick link, and "Nothing is wrong with your order" becomes
  "Nothing is wrong with your purchase".
- A comment shorter than the 10 characters the server asks for is explained before sending ("Good" was refused). Messages
  are shown in the form they belong to, not at the end of the page.
- As decided in 053 §0b, the page never says that reviews are checked before they show.
- The preview WhatsApp draws shows the shop's name and "Write a review", with no name or product.

## 7. Technical
- All calls go through server actions, in `app/actions/reviewLinks.ts`. None is cached, and none clears the product
  caches: making a link changes nothing in the shop. Approving a review already does.
- The link lives only in the open panel's state: not in browser storage, the address bar or a log.
- Works from 375 px. Buttons at least 44 px high. The result is announced to screen readers and takes the focus.
- Before writing Next.js code, read `node_modules/next/dist/docs/`.
- Until the backend is released, the block shows "Could not load the review link" with "Try again"; the rest of the order
  works.

## 8. Tests
- Unit: every state of the block; who sees what (moderator, admin); message text, phone formats, no phone; no star chosen;
  the phone is not part of what is sent.
- The manual order form after its search has moved.
- Browser at 375, 768 and 1440 px against a local backend: enter a WhatsApp order without an email, mark it delivered,
  make the link, check the WhatsApp address without sending anything, review signed out, approve, see it on the product
  page with the "Verified" badge; the same with a quick link, badge included; new link, old one refused; cancel; refund the
  order, link refused.
- The page's preview data holds no token, name or product.
- The review page sends nothing to Meta (the 071 D10 checks, on a link made by staff).

## 9. Phases
1. Review page (§6), order block and message (§3, §4), with backend phase 1.
2. "Links" tab, product search, source on the approval cards (§5), with backend phase 2.
3. Browser checks, production build, test-case file.
4. Release of both parts together, after the backend.
