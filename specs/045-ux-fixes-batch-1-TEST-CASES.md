# Test cases — UX fixes batch 1 (spec 045, all six phases)

Backend tests live in `ibd-backend/specs/046-…`, `047-…`, `048-…-TEST-CASES.md`. Baseline before this batch: vitest 224 pass / 11 pre-existing failures (`Buttons.test`, `user-flows.test`, `VariantManagement.test` — unrelated: missing module / next-auth resolution / fixtures). After: **249 pass / the same 11**.

## A. Automated (vitest)
| # | Case | File |
|---|---|---|
| A1 | `categoryPath` lower-cases, trims, encodes; `displayCategoryName` | `tests/unit/collections.test.ts` |
| A2 | `formatRs` groups thousands, drops `.00`, handles strings/NaN | same |
| A3 | `humanOrderNumber` prefers the short number | `tests/unit/orderNumber.test.ts` |
| A4 | Gift wrap: message cleaning (whitespace, 120 cap, Urdu/emoji), one fee per line, "only while the feature is on" rule | `tests/unit/giftWrap.test.tsx` |
| A5 | `<GiftWrapOption>`: fee + no-return note shown, message box only when ticked, `maxlength` 120 and counter | same |
| A6 | Admin access: staff roles; moderator opens only dashboard/orders/payment verification/product list; look-alike paths and customers refused | `tests/unit/adminAccess.test.ts` |
| A7 | Checkout payload/XPay path still correct with the gift-wrap hooks (settings mocked "all off" in `tests/setup.tsx`) | `checkout-order-payment-method.test.tsx`, `checkout-xpay-path.test.tsx` |
| A8 | Updated for lower-case URLs / `Rs. 250` | `CategoryBar.test.tsx`, `VariantSelector.test.tsx` |
| A9 | Secure-payments section: methods from the backend (cards first, unknown ignored, fallback card + JazzCash), copy and link, empty list renders nothing, env switch off unless exactly `"true"` | `tests/unit/securePayments.test.tsx` |
| A10 | `tsc --noEmit` clean; `npm run build` OK (all admin pages listed) | — |

## B. Manual / browser (dev DB + local backend; Playwright where noted)
### Phase 1 — content & consistency
| # | Steps | Expected |
|---|---|---|
| B1 | Footer, category bar, search, quick-category, product breadcrumb, sitemap | every category link is lower-case (`/products?category=office%20supplies`), no 301 hop |
| B2 | Prices on cards, PDP, cart, checkout, account | one format: `Rs. 1,500` |
| B3 | Delivery wording (header, PDP, cart, checkout, account, shipping page) | "2–4 business days" everywhere; no invented estimates |
| B4 | Tab titles on storefront and admin pages | unique, descriptive |
| B5 | Terms and Privacy | same container/fonts as the site |
### Phase 2 — accessibility (storefront)
| B6 | Page sweep at 320/375/768/1440 | one `<main>`, one `<h1>`, no heading jumps, labelled fields, no duplicate ids |
| B7 | Keyboard only: `/products` filters and in-stock switch | operable, `role="switch"` |
### Phase 3 — mobile UX (Playwright 320/375/414/768/1440)
| B8 | `/products` | 2/2/2/2/3 columns, equal card heights, Add to Cart full-width row, no overflow |
| B9 | Product page on a phone | one-line breadcrumb, readable tabs, sticky Add to Cart bar appears/disappears, WhatsApp icon lifts, facts list |
| B10 | Cart | aligned columns, wrapped names, space above Proceed |
| B11 | Checkout | Name → Phone → Email → Street → City → Postal → Province; no promo bar/category bar/footer; real checkboxes |
| B12 | Track order | help text + WhatsApp link |
### Phase 4 — short order numbers
| B13 | Place a COD test order (not on production) | success page, emails and admin show `IBD-AB000`; link prefilled |
| B14 | Track order with email + short number (any case, with/without `IBD-`/`#`) | opens; wrong email → the same generic message |
| B15 | Old long reference + email | still opens |
| B16 | More than 5 lookups/15 min from one IP, or 10 failed/hour for one email | friendly "try again later" |
### Phase 5 — gift wrap + feature switch (verified 2026-10-11)
| B17 | Admin → Features: switch Gift wrap off | product page, cart, checkout show no wrap option; an old saved choice is ignored |
| B18 | Switch on, fee 200 | product page shows the option, fee and "Wrapped gifts can't be returned" |
| B19 | Tick wrap, message "Happy birthday Sara!", Add to Cart | cart line ticked with message; summary has a separate **Gift wrap Rs. 200**; total +200; free-delivery progress unchanged |
| B20 | Quantity 3 of one product | still one fee |
| B21 | Product with "Gift wrap available" unticked in admin | no option on its page |
| B22 | Place a wrapped order (test only) | emails show 🎁 line + message + Gift wrap row; admin order shows the packer box; **Mark as wrapped** sets the badge; account/track pages show the cancel/return rule |
| B23 | Terms §7.3, Shipping & returns, FAQ | state the wrap rule |
### Phase 6 — admin
| B24 | Open `/admin` as admin (375/768/1440) | no promo bar, header, category bar, footer or WhatsApp; slim top bar with **View store ↗** (new tab); sidebar (desktop) / drawer (phone); `/admin` → dashboard |
| B25 | Dashboard | Needs-attention first; today vs yesterday; 7/30-day chart; latest orders; running low; best sellers; two stat cards per row on phones; empty states; no overflow |
| B26 | Moderator account | sees Dashboard, Orders, Payment verification, Products (view-only); `/admin/users`, `/features`, `/products/new`, `/shipping-methods`, `/promo-codes`, `/categories` redirect to the dashboard; API refuses them (403) |
| B27 | Customer account opens `/admin` | redirected to the home page; no admin link anywhere |
| B28 | Admin → Users | Moderators filter; promoting a user shows the explanation; demoting the only admin is refused |
| B29 | Orders: search a guest by name/phone/email; date range; expanded view buttons | works; Copy address / Maps / WhatsApp / Call |
| B30 | Sweep of 10 admin pages × 375 and 1440 | unique titles, one `<h1>`, no heading jumps, no unnamed controls, targets ≥ 32 px, no overflow, no console errors |

### Phase 7 — homepage "Pay online, safely"
| # | Steps | Expected |
|---|---|---|
| B31 | Start with `NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS=true`, open `/` | band appears after the bulk/school section with Debit & credit cards + JazzCash chips |
| B32 | 320 / 375 / 768 / 1440 px | stacks on phones, two columns on desktop, no horizontal scroll |
| B33 | Variable missing or `false` (rebuild/restart) | section absent from the page HTML; no `/payments/xpay/config` request from the homepage |
| B34 | Click "How payment works" | opens `/faq` |
| B35 | Keyboard / screen reader | one h2 "Pay online, safely", list announced as "Online payment methods", link focusable |

### Phase 7b — gift wraps pending in Orders
| # | Steps | Expected |
|---|---|---|
| B36 | Gift wrap on; place/flag an order with a wrap, confirm it | `/admin/orders` shows the amber banner "N orders have gift wraps pending" |
| B37 | Click **Show only these** | only those orders; counts on the status buttons describe them; **Show all orders** returns |
| B38 | Dashboard → "Orders with gift wrap still to do" | opens `/admin/orders?giftWrap=pending` already filtered |
| B39 | Expand an order, **Mark as wrapped** | banner count drops; when the last one is done the banner says all done / disappears on reload |
| B40 | Shipped / delivered / cancelled orders with an unwrapped line | not counted, not listed |
| B41 | No gift wraps pending | no banner at all |
| B42 | Orders page with more than 10 orders | all (up to 100) listed; status buttons filter and counts are real |
| B43 | Moderator account | can see and use the banner and filter |
| B44 | Wrap every pending order | banner says "All gift wraps are done"; the **Gift wrap** filter stays and **Wrapped (n)** lists them |
| B45 | Filter **All gift-wrapped** | pending, wrapped and also shipped/cancelled orders that had gift wrap |
| B46 | Order list (any filter) | gift-wrapped orders carry a badge: to wrap / wrapped / not wrapped; orders without gift wrap have none |
| B47 | Gift wrap switched off and no gift-wrapped orders ever | no filter, no banner, no badges |

## C. Before going live (owner)
Production `prisma migrate deploy` for backend specs 046, 047, 048 (together with the backend); set Standard Delivery Description **and** Estimated delivery to "2-4 business days"; decide when to switch **Gift wrap** on in Admin → Features; promote staff to **Moderator** in Admin → Users; when online payment is live set `NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS=true` and rebuild; remove the leftover dev test account `mod-test-spec048@example.test` from the dev DB (done at the end of this batch).
