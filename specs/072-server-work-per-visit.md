# 072 — Less server work per visit: narrow proxy, cached product lists, quiet menus

**Status:** built and tested 2026-12-21 on branch `perf/middleware-and-cached-lists`; not pushed, not deployed.
[Progress](./072-Progress.md) · [Test cases](./072-server-work-per-visit-TEST-CASES.md) · Continues spec
[047](./047-vercel-usage-and-storefront-caching.md). API half: `ibd-backend/specs/070-neon-idle-again.md`.

## 1. Problem

Vercel's free plan includes 4 hours of function CPU a month. They were used up and the shop went offline (402
`DEPLOYMENT_DISABLED`, seen 2026-12-21). The owner's usage page named two causes: `/products` and the middleware.

## 2. Measured before (production build, local API, Chromium)

| Visit, 1440 px | Proxy runs | Function runs |
|---|---|---|
| Homepage | 31 | 16 |
| `/products` | 26 | 14 |
| A category | 29 | 17 |

- `proxy.ts` matched every page. The host runs it before looking in its cache, so cached pages cost CPU too. For most
  pages it only added security headers.
- Next.js loads the links it can see in advance. The header, category bar and footer are on every page, and most of the
  runs above are their links.
- `/products`, `/category/<slug>` and `/brand/<slug>` read the query string, which makes Next.js render them on every
  visit.

## 3. After

| Visit | Proxy runs | Function runs |
|---|---|---|
| Homepage, 1440 px | 31 → **0** | 16 → **3** |
| Homepage, 375 px | 21 → **0** | 15 → **3** |
| `/products`, 375 px | 13 → **0** | 10 → **3** |
| A category, 375 px | 13 → **0** | 10 → **3** |

Of the 3 that are left, 2 are the sign-in check (`/api/auth/session`, §6) and 1 is Vercel's own script, which is a missing
page on a local server. A filter, search or page change is one function run each, as before.

### 3.1 Processor time (what the plan counts)
One recorded visit (home, shop, page 2, a brand, a search, a category, a product; 1440 px), replayed on both builds with
only the requests that run a function:

| | Before | After |
|---|---|---|
| Function runs | 79 | 13 |
| Processor time | 649 ms | **48.7 ms (13 times less)** |

The proxy's own cost on cached pages was too small to measure locally. Rebuilding one page after a product save costs about
51 ms. Local numbers: the ratio is the result, not the milliseconds. Vercel's usage page has the final word (VE-2).

## 4. Design

### 4.1 The proxy runs only where it decides something
`/login`, `/register`, `/user…`, `/admin…`, and `/products?category=…` (old category links, spec 065 D8). Its rules did not
change. The security headers moved to `lib/securityHeaders.ts`, used by `next.config.ts`: same names and values, now also
on redirects. **`CSP_ENFORCE` is now read when the site is built**, so changing it needs a redeploy.

### 4.2 Lists come from the cache
`lib/listRewrites.ts` maps each public address to an internal page under `app/lists`, inside the host's router, without
running code:

| Address | Internal page | HTML |
|---|---|---|
| `/products`, `?page=N`, `?collection=…` | `/lists/shop/<collection or all>/<page>` | Products, cached |
| `/category/<slug>`, `?page=N` | `/lists/category/<slug>/<page>` | Products, cached |
| `/brand/<slug>`, `?page=N` | `/lists/brand/<slug>/<page>` | Products, cached |
| Any of them with a search or filter | `/lists/filtered` | A loading picture; the browser loads the list |

- Each page is made on its first visit and kept for a day. The `catalog` tag clears it on every product, category, deal or
  stock write, as it does product pages.
- Unknown query parameters (`utm_source`, `fbclid`) no longer cause a render.
- When the API fails, a page is an error and is not stored, so an empty shop is never cached; a cached page keeps being
  served.
- Visitors who type an internal address are sent to `/products`.

### 4.3 The list is told its address
`useSearchParams` would leave the list out of a cached page's HTML. `ProductsPageClient` therefore starts from the address
the page was made for (`served`) and then follows the browser's own, read by a small component in its own `Suspense`.

### 4.4 Menus load in advance only under the pointer
Header, category bar, mobile menu and footer use `HoverPrefetchLink` (spec 047).

## 5. What visitors and search engines notice
- Pages for search engines: status, title, canonical address, robots rule, heading and number of products are the same as
  before on every address compared (test cases SE-1).
- Searches and filters show the loading picture first instead of arriving complete. They were never offered to search
  engines. Opened directly, their browser tab says "Shop All Products", also for a filtered category or brand.

## 6. Left for later
- `/api/auth/session` runs twice on each full page load, for guests too, and again when a tab gets the focus back.
- One product edit still clears every list and product page. Clearing only the pages it touches would save rebuilds.
- Loading searches and filters straight from the API in the browser, without a function: needs the API on the droplet
  (backend spec 060) and public reads allowed without a signature.
- Hobby is for non-commercial use only; lower usage does not change that.
