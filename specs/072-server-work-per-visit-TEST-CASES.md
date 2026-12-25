# 072 — Test cases: less server work per visit

✅ pass · ⬜ not run yet. Production build with `next start`, local API with signing enforced, local database, 2026-12-21.

| # | Case | Result |
|---|---|---|
| EX-1 | The proxy runs for sign-in, account, admin and old category links, and for nothing else | ✅ unit, Next.js's own matcher |
| EX-2 | Each list address leads to the right internal page (19 addresses), others are left alone | ✅ unit |
| EX-3 | Every page has the security headers; a review link keeps `no-referrer` and `no-store` | ✅ unit and real answers |
| SE-1 | 46 addresses before and after: pages for search engines keep status, title, canonical, robots, heading, products | ✅ |
| SE-2 | Searches and filters are `noindex`, without products in the HTML | ✅ |
| SE-3 | Unknown category or brand answers 404 | ✅ |
| SH-1 | Shop, paging, reload, Back, search, brand, several categories, collection, page past the end | ✅ 29/29 at 1440 px, 24/24 at 375 px, no console errors |
| RO-1 | Guest, customer, moderator and admin open exactly the pages they may | ✅ 29 checks |
| FR-1 | A price saved in the admin shows on the first visit to `/products`, the category and the product | ✅ |
| DN-1 | API down: cached pages still answer; others are an error and recover by themselves | ✅ |
| SI-1 | One sign-in check per page load: guest on 3 pages, customer on `/products`; 1440 and 375 px | ✅ browser |
| SI-2 | A sign-in and a sign-out in one tab show in another open tab by themselves | ✅ browser, 1440 px, and unit |
| SI-3 | Coming back to the tab: one check when signed in, none for a guest | ✅ unit |
| ST-1 | Storage missing, blocked or full: homepage and shop open, an added product is in the cart | ✅ browser, 375 px, 2026-12-25; before the fix: error page, endless cart, error page |
| ST-2 | The same three: a placed order is reported as placed and the cart is emptied | ✅ unit; fails on the old code |
| ST-3 | Working storage: the cart is saved as before | ✅ unit and browser |
| GP-1 | A guest types a password at checkout: it is not in the browser's storage, but is there for the order; after a reload the address is back and the password is empty | ✅ unit and browser, 375 and 1440 px, 2026-12-25 |
| GP-2 | A password saved by an older version is gone after the next page; the address stays. Also with a full storage or an unreadable form | ✅ unit; first part in the browser |
| TK-1 | Customer, admin and Google sign-in, then account, orders, cart and admin pages: no token in anything the browser receives, sends or stores, while the backend gets it on every signed-in call | ✅ browser with a sample backend, 626 answers scanned, 2026-12-25 |
| TK-2 | An access token that runs out is refreshed; a session ended by the backend leads to the login page with its message | ✅ browser |
| TK-3 | A Google code works once; a made-up ADMIN sign-in gives no session | ✅ unit and browser |
| TK-4 | Real Google account, new and existing, on the live site | ⬜ after the release |
| LO-1 | Logging out from the phone menu, the account page and the admin area ends that login at the backend; another device stays signed in; signing in again works | ✅ browser, 375 and 1440 px, 2026-12-25 |
| LO-2 | A cookie copied before the logout shows no address, order or phone number, is cleared, and its next page is the login page | ✅ browser; it worked before the logout |
| LO-3 | Backend down or answering with an error: signed out of the browser all the same, no token in the log | ✅ unit and browser |
| LO-4 | Dashboard list: no reviews for a moderator, still there for an admin | ✅ unit and browser |
| LO-5 | The last admin deleting their account is told why it is refused | ✅ browser |
| RT-1 | Only the session route asks for a new refresh token; an older backend that sends none is fine | ✅ unit |
| RT-2 | Access tokens of about 2 seconds, 72 pages in 3 tabs at once, and admin pages for half a minute: never signed out | ✅ browser, 375 and 1440 px, 2026-12-25 |
| RT-3 | Four lost answers in a row, minutes apart: still signed in | ✅ browser |
| RT-4 | A stolen older cookie shows nothing; the customer gets the message, keeps the cart and can sign in again | ✅ browser |
| CK-1 | Guest on a phone: quantity, wrong code, real code, double click on "Place Order": one order, right total, stock down, cart empty, order tracked | ✅ browser, 2026-12-25 |
| CK-2 | Price raised or stock gone while reviewing: told, nothing ordered; the next press uses the new price | ✅ browser |
| CK-3 | Two tabs press "Place Order" at once: one order, the other tab gets a message | ✅ browser |
| CK-4 | Account at checkout: no password and a weak one stay on the step with the reason; confirmation names the address; sign-in offers the email again; no password in browser storage | ✅ browser and `unverified-sign-in`, `checkout-idempotency` |
| CK-5 | Option with gift wrap, signed in: cart, review, total, order again, cancel, stock back | ✅ browser, 375 px |
| CK-6 | Guest cart joins the account; second device sees it; removed there, gone here; the next person on the device does not get it | ✅ browser |
| CK-7 | A guest's wishlist survives page loads and joins the account; after logout it is gone | ✅ browser and `guest-wishlist` |
| CK-8 | A product without a description opens in the shop and in the admin area | ✅ browser and `ProductWithoutDescription` |
| CK-9 | 18 shop addresses at 375 px, 15 admin pages at 1440 and 9 at 375: open, no page errors, nothing too wide; admin makes a promo code and a product | ✅ browser |
| CK-11 | Logout empties the device (page and phone menu), the account keeps the cart, the next person sees none, the first gets it back once | ✅ browser and `logout-cart`, 2026-12-25 |
| CK-12 | A second open tab empties too and does not bring the cart back | ✅ browser |
| CK-13 | A line the account does not hold is sent before logging out; a failed logout keeps the cart | ✅ `logout-cart` |
| SI-1 | Renewal without an answer, with 429, 400 and 503: still signed in, renewed at the next read; a 401 signs out | ✅ `stay-signed-in` |
| SI-2 | Admin area with a database asleep for 4 seconds, then with the backend stopped and started again: never asked to sign in | ✅ browser, 375 px, 2026-12-25 |
| SI-3 | Remember me by clicking its words: ticked, cookie of 30 days; "false" is sent as no | ✅ browser, 375 and 1440 px, and `stay-signed-in` |
| SI-4 | A login past its last day ends without a message | ✅ `stay-signed-in` |
| SI-5 | A click in the admin area after 5 minutes renews once; the shop's pages do not ask | ✅ `session-provider` |
| CK-10 | Receipt upload, card payment, real emails and Google sign-in | ⬜ on the live site |
| VE-1 | On a Vercel preview: `/products?page=2` and `/category/<slug>` answer with `x-vercel-cache: HIT` on the second visit | ⬜ |
| VE-2 | On Vercel: usage per day clearly lower than before | ⬜ after the release |
