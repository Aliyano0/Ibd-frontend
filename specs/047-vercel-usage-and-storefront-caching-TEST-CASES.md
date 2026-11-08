# Test cases — Vercel usage and storefront caching (spec 047)

Backend side: `ibd-backend/specs/050-public-catalogue-cache-TEST-CASES.md`.
Full vitest run 2026-11-08: **287 pass / 11 fail**. The 11 are the same pre-existing failures as before this spec (`Buttons.test`, `user-flows.test`, `VariantManagement.test`).

## A. Automated — `tests/unit/cache-invalidation.test.ts` (27/27 passing)
| # | Case |
|---|---|
| A1 | Reads (`GET`) clear nothing |
| A2 | Admin product/variant/image/stock/default-variant/review writes (9 paths) clear `catalog` with `updateTag` |
| A3 | Category writes (`/categories…`, `/admin/categories…`, reorder) clear `categories` + `catalog` |
| A4 | Shipping-method writes clear `shipping`; `/admin/features` writes clear `store-settings` |
| A5 | Order create / cancel / admin status / admin payment-status refresh `catalog` with `revalidateTag(…, 'max')` |
| A6 | Auth, cart, wishlist, draft, track, receipt, inquiry, promo-code and XPay-intent writes clear nothing (9 paths) |
| A7 | The query string is ignored; prefixes match whole path segments (`/productsx` does not match) |
| A8 | `invalidateAfterWrite` uses `updateTag` for admin edits, `revalidateTag('catalog', 'max')` for orders |
| A9 | Outside a Server Action (`updateTag` throws) it falls back to `revalidateTag(tag, { expire: 0 })` |
| A10 | It never throws, even when both APIs fail |

## B. Production build (`npm run build`, API pointed at the local backend)
| # | Check | Result |
|---|---|---|
| B1 | Build succeeds | ✅ (a first attempt timed out pre-rendering `/` while the dev database stalled for ~3 min; the rebuild passed) |
| B2 | Route table | `/product/[slug]` = `●` (ISR via `generateStaticParams`), `/` `/faq` `/shipping-and-returns` = 1 h, other static pages 1 d, `/products` dynamic |

## C. Browser — production server (`next start`) + local backend on the dev database, jobs off
Counted: server-action POSTs (each is a Vercel function call) and `x-nextjs-cache` on the document.

| # | Page (375 and 1440 px) | Before (from code) | After |
|---|---|---|---|
| C1 | `/` | Header categories + store settings | **0** server actions; `HIT` |
| C2 | `/product/<no variants>` | variants + store settings + categories (+ page render each time) | **0**; first visit `MISS`, then `HIT` |
| C3 | `/product/whiteboard` (3 variants) | as C2 + variant images | **1** (variant images only); `HIT` |
| C4 | `/products` | categories ×2 + product list ×3 (duplicate fetch) | **1** product-list call |
| C5 | `/products?category=writing%20instruments` (category-bar link) | unfiltered list, then filtered list | **1** call, already filtered; page shows "Writing Instruments · 6 items found" with the filter chip |
| C6 | Hover prefetch on `/products` | every card in view prefetched | **0** product prefetches on load; hovering a card prefetches it |
| C7 | Layout | — | No sideways overflow at 375 / 1440; category bar filled on first paint; gift-wrap option shown on product pages (feature on in dev) |
| C8 | Console | — | Only the Vercel Speed Insights script 404, which exists only on Vercel |

## D. Manual — after deploying (owner)
| # | Steps | Expected |
|---|---|---|
| D1 | Vercel → Usage → Functions after 24 h | `/product/[slug]` and `/products` invocations far below the 229 / 178 per 12 h seen on 2026-11-08 |
| D2 | Admin: change a product's price, then open its page in a private window | New price shows on the first load |
| D3 | Admin: rename a category | Header category bar shows the new name on the next page load |
| D4 | Admin → Features: switch gift wrap off | Gift-wrap option disappears from product pages on the next load |
| D5 | Admin: change the standard shipping free-delivery amount | Banner and product page show the new amount |
| D6 | Open a product URL that does not exist | 404 page |
| D7 | Neon → Monitoring, 24–48 h after frontend 047 + backend 050 | No 10-minute wake cycle; long suspended stretches |

## E. Phases 9–10 (2026-11-09) — production build + local backend on the dev database
A temporary photo was added to the Whiteboard **2x3** variant in the dev database for E1–E3 and removed afterwards.

| # | Check (375 and 1440 px) | Result |
|---|---|---|
| E1 | `/product/whiteboard` loads with 2x3 (default, has a photo) | Gallery shows the **variant photo**; SKU 2X3; **0** server actions |
| E2 | Pick 3x4 (no photo) | Gallery shows the **product photo**; price Rs. 4,500, SKU 3X4; **0** server actions (no fetch for `imageCount: 0`) |
| E3 | Pick 2x3 again | Variant photo again; still **0** server actions |
| E4 | `GET /products/:id/variants` | Each variant has `imageCount` (2x3: 1, others: 0); no `_count` in the response |
| E5 | Logged out: `/admin`, `/admin/products`, `/user`, `/user/orders` | Redirect to `/login?callbackUrl=<path>`; `/login`, `/products`, `/product/whiteboard` load normally |
| E6 | Layout | No sideways overflow; no page errors |
| E7 | Full vitest | 287 pass / the same 11 pre-existing failures |

**Found during E1:** a variants answer cached before `imageCount` existed hid the photo until the cache was cleared. In production that means **deploy the backend before the frontend** (spec §4.7).

### Manual — after deploying (owner)
| # | Steps | Expected |
|---|---|---|
| E8 | Admin: upload a photo to one variant, open the product page and pick that variant | The variant's photo shows; other variants show the product photos |
| E9 | Log in as a customer, browse product pages for a while, then open `/user/orders` | Still logged in; orders load (session refresh unaffected by the proxy change) |
