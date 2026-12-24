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
| VE-1 | On a Vercel preview: `/products?page=2` and `/category/<slug>` answer with `x-vercel-cache: HIT` on the second visit | ⬜ |
| VE-2 | On Vercel: usage per day clearly lower than before | ⬜ after the release |
