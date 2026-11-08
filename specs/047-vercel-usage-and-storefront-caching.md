# 047 — Vercel usage and storefront caching

**Status:** ✅ Implemented 2026-11-08 (uncommitted, not deployed) — see [Progress](./047-Progress.md) · [Test cases](./047-vercel-usage-and-storefront-caching-TEST-CASES.md)
**Backend:** `ibd-backend/specs/050-public-catalogue-cache.md` (the API answers public reads from memory)

---

## 1. Problem (2026-11-08)
- **Vercel Hobby:** 3 h 35 m of the 4 h monthly Active CPU used. In 12 h: `/product/[slug]` 229 invocations, `/products` 178, `/` 37, `/api/auth/[...nextauth]` 20, everything else single digits. Known bots were a small share (DuckAssistBot 34, OAI-SearchBot 3, ChatGPT-User 2).
- **Neon:** woke about every 10 minutes all day (32.34 CU-hours in one week). The backend log showed the calls coming from Vercel (`54.89.250.206`, AWS us-east-1, user-agent `node`).

## 2. Root cause
Since the move to Server Actions (2026-09-06, `da0354f`), browser-side data loading goes through Vercel: **a server action called from a client component is a POST to the current page's URL**, so it counts as an invocation of that route. On a fresh load, one product view cost up to five invocations:

1. the page render (uncached: the product fetch had no cache option, so every request rendered anew);
2. variants, fetched by the browser on mount;
3. variant images, when a variant is auto-selected;
4. store settings (`useStoreSettings`);
5. the header's category bar (`Header.tsx`, on every page load).

Each invocation also called the backend, which queried Neon. `/products` was similar: categories in the header and again in the page, then the product list, all from the browser. Shorter refresh times (store settings 30 s, shipping 5 min) capped how long any page could stay cached.

## 3. Decisions (owner, 2026-11-08)
| # | Decision |
|---|---|
| D1 | Product pages are cached; the owner asked whether freshness can exceed 1 h → **24 h**, safe because every write that changes a product clears the cache at once (D6). |
| D2 | **Category tree cached permanently**: it changes rarely. An admin category edit still clears it. |
| D3 | `/products`: option **2a**, keep server rendering (SEO), serve its data from the cache. |
| D4 | Refresh intervals: homepage, FAQ and shipping page 5 min → **1 h**; store settings 30 s → cached until changed (day-long safety net, see §4.4). |
| D5 | Product-card prefetch: **on hover only**. |
| D6 | Backend cache (backend spec 050). |
| D7 | **Bots left alone**: too few requests to matter. |

## 4. Design
### 4.1 Tags and lifetimes — `lib/cache.ts`
| Tag | Data | Lifetime |
|---|---|---|
| `catalog` | products, lists, product by slug/id, variants, variant images, category product lists | 24 h |
| `categories` | category tree (permanent), category list/by id/by slug | tree: `false` (until cleared); others 24 h |
| `shipping` | active shipping methods | 24 h |
| `store-settings` | feature switches, gift-wrap fee | 24 h |

`cachedFetch(tags, revalidate)` builds the `next: { revalidate, tags }` option. Admin-only reads (`includeInactive`, `{ admin: true }`) carry the session token and are **never** cached.

**Why so long?** Per the Next 16 docs (*Caching without Cache Components → Revalidation frequency*), a route refreshes as often as its shortest-lived fetch. The category tree, store settings and shipping methods are read in the **root layout**, so they sit on every page; any shorter lifetime would make every cached page refresh that often too.

### 4.2 Invalidation — one place
`apiClient` calls `invalidateAfterWrite(endpoint, method)` after **every successful non-GET** (`lib/api-client.ts`). The two multipart uploads that bypass `apiClient` (`uploadProductImages`, `uploadVariantImages`) call it themselves.

| Backend path (write) | Tags | How |
|---|---|---|
| `/categories…`, `/admin/categories…` | `categories`, `catalog` | `updateTag` (next request waits for fresh data) |
| `/shipping-methods…` | `shipping` | `updateTag` |
| `/admin/features…` | `store-settings` | `updateTag` |
| `/products…`, `/admin/products…`, `/variants…`, `/variant-images…`, `/admin/variants…` | `catalog` | `updateTag` |
| `/admin/reviews…` | `catalog` | `updateTag` |
| `POST /orders`, `/orders/:id/cancel`, `/admin/orders/:id/status`, `/admin/orders/:id/payment-status` | `catalog` | `revalidateTag(…, 'max')`: stock moved; stale-while-revalidate is enough |
| everything else (auth, cart, wishlist, drafts, track, receipts, inquiries, promo codes, payments) | — | nothing |

`updateTag` only works inside a Server Action; elsewhere it throws, so the helper falls back to `revalidateTag(tag, { expire: 0 })`. Invalidation never throws: a successful write is never reported as a failure because of the cache.

### 4.3 Fewer function calls per page
| Where | Before | After |
|---|---|---|
| `app/product/[slug]/page.tsx` | rendered on every request | `generateStaticParams() → []` + `revalidate = 86400`: built on first visit, then served from cache (ISR) |
| product page variants | browser server action on mount | loaded on the server with the page (`initialVariants`); the browser fetches only if that failed |
| `Header` categories | browser server action on every page load | root layout loads the tree (cached) and passes `initialCategories` |
| `useStoreSettings` | browser server action once per load | root layout loads settings (cached) into `StoreSettingsProvider`; the hook reads the context, browser fetch kept as fallback |
| `/products` categories | browser server action | `page.tsx` loads the tree (cached) and passes `initialCategories` |
| `/products` product list | browser server action (uncached), sent **3×** per visit (see §4.5) | one server action per real filter change; its fetch is cached on Vercel and backend, so it no longer reaches Neon |
| product cards | prefetch every card in view | `HoverPrefetchLink`: prefetch on hover only |

### 4.4 Product page safety: never cache a false 404
With ISR, a 404 caused by a backend timeout would hide a real product for a day. `productOrThrow` calls `notFound()` **only** for `NOT_FOUND` / `VALIDATION_ERROR`; any other failure throws, so ISR keeps serving the last good page (or shows the error page on a first visit) and tries again on the next request.

### 4.5 `/products` sent the same request three times (found in the browser check)
`useProductFilters` returns a new `apiParams` object, with identical content, when its URL-sync effect runs on mount and again when the 300 ms price debounce settles. The listing fetched on object identity, so every visit sent `getProducts({page:1,limit:9})` three times. A category link also sent an unfiltered request before the filtered one, because the URL's category was applied only after the first render.
- `ProductsPageClient` now fetches when `JSON.stringify(apiParams)` changes, not the object.
- `useProductFilters` starts from the URL's filters on the first render (`readUrlFilters`) when the categories are already known, which they now are, because the page passes them from the server.
Result: one request per visit, already filtered (test cases C4–C5).

## 5. What stays stale, and for how long
- Writes made outside the site (a script, a manual database edit): up to 24 h on Vercel, plus up to 1 h on the backend.
- The abandoned-order sweep returns stock on the backend without going through the frontend. Product pages can show that stock as still taken for up to 24 h (or until the next catalogue write). XPay is not live, so this does not happen today.
- Order-driven stock refreshes use stale-while-revalidate: the first visitor after an order sees the old figure once while the page refreshes in the background. Cart and checkout always check stock live (`/products/:id/stock` is uncached on both sides).

## 6. Not done (deliberately)
- **Variant images** on auto-select are still fetched from the browser (the variants API does not include images). One call, only on products with variants, now cached on Vercel and the backend.
- **`proxy.ts`** decrypts the session (`auth()`) on every page request, including pages served from cache. Anonymous visitors have no cookie, so the cost is small. Possible follow-up: call `auth()` only for `/login`, `/register`, `/user*`, `/admin*`.
- **Cache Components** (`cacheComponents: true`) stays off. This spec uses the previous caching model, which Next 16 still supports.

## 7. Files
| File | Change |
|---|---|
| `lib/cache.ts` | **new**: tags, lifetimes, `cachedFetch`, `tagsForWrite`, `invalidateAfterWrite` |
| `lib/api-client.ts` | invalidates after each successful write |
| `app/actions/products.ts`, `variants.ts`, `variant-images.ts`, `shippingMethods.ts`, `storeSettings.ts` | public reads cached + tagged; `getCategoryTreeView()` / `getShippingMethods()` no longer take a refresh argument |
| `app/actions/admin.ts`, `variant-images.ts` | image uploads invalidate |
| `app/product/[slug]/page.tsx` | ISR (`generateStaticParams`, `revalidate = 86400`), server variants, `productOrThrow` |
| `app/product/[slug]/ProductDetailClient.tsx` | `initialVariants` prop |
| `app/layout.tsx` | loads category tree + store settings; `StoreSettingsProvider`; `Header initialCategories` |
| `components/Header.tsx` | `initialCategories` prop |
| `hooks/useStoreSettings.ts` | `StoreSettingsProvider` + context |
| `app/products/page.tsx`, `ProductsPageClient.tsx` | server-loaded categories |
| `app/page.tsx`, `app/faq/page.tsx`, `app/shipping-and-returns/page.tsx`, `components/AnnouncementBanner.tsx` | 1 h page refresh; long-lived tagged data |
| `components/HoverPrefetchLink.tsx` | **new**; used by `ProductGridCard`, `ProductCarouselCard`, `ProductListCard` |
| `app/products/ProductsPageClient.tsx`, `hooks/useProductFilters.ts` | fetch on content change; start from the URL's filters (§4.5) |
| `tests/unit/cache-invalidation.test.ts` | **new**: 27 cases |

## 8. Change log
| Date | Change |
|---|---|
| 2026-11-08 | Spec written with the owner's decisions; all phases implemented. Browser check found and fixed the triple `/products` request (§4.5). |
