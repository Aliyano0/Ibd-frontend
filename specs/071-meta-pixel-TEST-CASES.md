# 071: Test cases — Meta Pixel

## 1. Unit tests (run 2026-12-20: ✅ 1443/1443 in the full suite)
`tests/unit/meta-pixel.test.ts` (18) and `tests/unit/xpay-csp.test.ts` (+1, 2 updated).

| # | Case | Result |
|---|---|---|
| U1 | On only in a production build with a digits-only ID; empty, `off`, quoted ID, dev and test builds → off; spaces trimmed | ✅ |
| U2 | Off → `trackPixel` sends and queues nothing | ✅ |
| U3 | After the base code: `fbq('track', event, params, { eventID })` | ✅ |
| U4 | Before the base code: events wait in `__ibdPixelQueue`, in order | ✅ |
| U5 | `/admin`, `/admin/orders`, `/admin/products/new` send nothing; `/administrators-guide` does | ✅ |
| U6 | A throwing `fbq` never throws into the shop | ✅ |
| U7 | Basket contents: variants of one product added up, temp ids and zero quantities dropped, kits included, prices rounded | ✅ |
| U8 | AddToCart value = unit price × quantity; ViewContent one unit; no empty fields | ✅ |
| U9 | AddToCart with quantity 0 sends nothing | ✅ |
| U10 | Purchase once per order, id `purchase-<orderNumber>`, no Purchase without an order number | ✅ |
| U10b | Purchase `order_id` is the customer's number (IBD-…); the eventID keeps the internal one | ✅ |
| U11 | Contact: wa.me / api.whatsapp.com / tel: / mailto: recognised, other links not | ✅ |
| U12 | Base code: init with matching data, then the first PageView, then the queue; no `disablePushState` | ✅ |
| U13 | Base code cannot be broken out of (`</script>` in an email, a non-numeric ID → empty code) | ✅ |
| U14 | Base code runs: init, PageView, then queued events in order, queue emptied | ✅ |
| U15 | Matching data: trimmed lowercase email + account id only | ✅ |
| U15b | `mustLoadFully`: only while the Pixel runs, only same-site /admin paths | ✅ |
| U15c | `pushLeavingPixel`: in-app push when no full load is needed | ✅ |
| U16 | CSP: Meta script host in `script-src`, event host in `connect-src`, exact hosts, nothing framed, in all policy shapes | ✅ |

## 2. Browser pass — ✅ 24/24 on 2026-12-20 (+ B17 by `curl`)
Local production build with `NEXT_PUBLIC_META_PIXEL_ID=1214413414661897`, local backend on the local Docker DB, headless
Chromium. Meta's script loaded from `connect.facebook.net`; every `*.facebook.com` request was answered inside the test
browser and recorded (and `*.facebook.com` was mapped to nowhere in DNS), so **no test event reached Meta**. Sentry blocked.
Widths 1440 and 375.

**Test setup gotcha:** Meta's script sends nothing from a browser that looks automated. Headless Chromium needs a normal
Chrome user agent and `--disable-blink-features=AutomationControlled`, or every event check fails with zero requests.

| # | Do | Expect | Result |
|---|---|---|---|
| B1 | Open `/` | `fbevents.js` loads once; one PageView; base code tag once | ✅ |
| B1b | — | Meta's history tracking left on | ✅ |
| B2 | Header link to `/products` (in-app) | Exactly one PageView, `/products` | ✅ |
| B2b | Browser Back | One PageView, no Search | ✅ |
| B3 | Search "notebook" (push `/products?search=notebook`) | One PageView + one Search `search_string=notebook` | ✅ |
| B3b | Same term + a sort filter | PageView, no second Search | ✅ |
| B4 | Open a product page (full load) | PageView then ViewContent: product id, name, value 950, PKR | ✅ |
| B5 | Quantity 2, add to cart (guest) | AddToCart, quantity 2, item_price 950, value 1900 | ✅ |
| B6 | Add to wishlist | AddToWishlist, product id, value 950 | ✅ |
| B7 | Click the WhatsApp button | Contact `contact_method=whatsapp` | ✅ |
| B8 | Kit page + add kit | ViewContent + AddToCart for the kit | ⏭ not run: no kits in the local DB (switch off). Same helpers as B4/B5 |
| B9a | Open `/checkout` | InitiateCheckout once, num_items 2, value 1900 | ✅ |
| B9b | Address, Cash on Delivery, Review Order | AddPaymentInfo `payment_type=cod`, value 2300 (with delivery) | ✅ |
| B10 | Place the order | One Purchase: eventID `purchase-<internal number>`, value 2300 = screen total, PKR, num_items 2, `order_id=IBD-ZH518` = number on screen, contents match the cart | ✅ |
| B10b | Wait 3 s more | Still one Purchase | ✅ |
| B11 | Bank-transfer order | Purchase before the redirect | ⏭ not run: needs a receipt upload (Cloudinary off locally). Code path reviewed: same `trackPurchase` before `router.replace` |
| B12 | Register (`@example.test`, deleted afterwards) | CompleteRegistration | ✅ |
| B13 | Bulk-order request | Lead | ⏭ not run: the quote form is off in this build (`NEXT_PUBLIC_ENABLE_QUOTE_FORM` unset) |
| B14 | `/admin/dashboard` fresh load (admin) | No base code, no `fbq`, no Meta requests | ✅ |
| B15a | `/user` → account page's admin link | Fresh page load, no admin event, no `fbq` on admin | ✅ |
| B15b | From admin, in-app to `/products` | Pixel starts there: one PageView `/products` | ✅ |
| B15c | Logged out → `/admin/dashboard` → login (Pixel runs on the login page) | Login redirect is a fresh page load; no admin event | ✅ |
| B15d | Shop page, code calls `router.push("/admin/orders")` (no guard) | Page reloads on admin, Pixel gone; **one PageView `/admin/orders` sent before the reload** (known limit, D4), none after | ✅ as designed |
| B16 | Signed-in customer | PageView carries `ud[em]` and `ud[external_id]` as SHA-256 hashes, no plain email | ✅ |
| B17 | Build without the variable | No Pixel id anywhere in `.next`; served page has no base code and no noscript image (only the footer's Facebook page link) | ✅ |
| B18 | 375 px: `/`, product page, `/products` | No sideways scroll, no visible Meta image; screenshots checked | ✅ |

Also seen: Meta's own `SubscribedButtonClick` automatic events (Events Manager setting, see spec §3). No CSP report
for any Meta host (the only console refusals were `/_vercel/speed-insights/script.js`, which only exists on Vercel).

Test data removed afterwards: 4 test orders, 4 test users; the notebook's stock restored to 86.

## 3. After release (owner, Meta Events Manager → Test events)
| # | Check | Result |
|---|---|---|
| R1 | Live site PageView, ViewContent, AddToCart arrive | |
| R2 | One real COD order shows one Purchase with the right value in PKR | |
| R3 | Meta Pixel Helper (browser extension) shows no errors or duplicate events | |

## 4. Private addresses (D10) — run 2026-12-25
Unit: 5 new cases in `tests/unit/meta-pixel.test.ts` (addresses recognised one level down too; nothing sent or queued; full
load to reach them and to leave them; no change with the Pixel off). Full suite ✅ 1583/1583.

Browser: production build with the Pixel ID and a stand-in backend, no database. Requests to `*.facebook.com` were answered
inside the test browser, so nothing reached Meta. The code in the addresses was made up.

| # | Do | Expect | Result |
|---|---|---|---|
| P1 | `/about?x=<code>` (an ordinary page) | Meta gets the full address: this is what the rule prevents | ✅ seen |
| P2–P6 | Open `/review/<code>`, `/reset-password?token=`, `/verify-email?token=`, `/checkout?resume=`, `/login?callbackUrl=/checkout?resume=` | Page works, no `fbq`, no request to Meta | ✅ 5/5 |
| P7 | Review page → logo | Fresh load, one PageView for `/`, previous page = site name only | ✅ |
| P8 | Back to the review page | Nothing sent | ✅ |
| P9 | Set a new password → sent on to `/login` | One PageView for `/login`, no code | ✅ |
| P10 | Back to the reset page | Nothing sent | ✅ |
| P11 | Email confirmed → "Login" (375 px) | One PageView, no code | ✅ |
| P12 | Shop page with the Pixel running → a saved-checkout link | Fresh load, no code sent | ✅ |
| P13 | `/` → `/about` | In-app as before, two PageViews | ✅ |
| P14 | Review page at 375 px | Works, no sideways scroll | ✅ |
| P15 | Account page → resume a saved checkout | Fresh load, no code sent | ⏭ not run: needs a signed-in customer with a saved checkout |
