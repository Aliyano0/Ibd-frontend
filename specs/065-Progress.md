# 065: Progress — better SEO

Spec: [065-seo-catalogue-discovery.md](./065-seo-catalogue-discovery.md) · Backend: `ibd-backend/specs/067-Progress.md`

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| Plan | Audit, spec; revised with Search Console data | ✅ written | 2026-12-14 | Links turned out not to be the main cause (spec §1). Waiting for "start" |
| 0. Baseline | Search Console export | ✅ | 2026-12-14 | 718 clicks, 29,814 impressions. Indexing report still useful (spec §6) |
| Delivery wording | "All over Pakistan" in place of "Karachi only, more cities coming soon" | ✅ released | 2026-12-14 | See below |
| 1. Quick fixes | Titles, descriptions, old-address redirects, sitemap, canonicals, social image, schema, specifications | ✅ released | 2026-12-14 | See below |
| 2a. Pages of 24 | Page size, `?page=2` addresses, real page links, own canonical and title | ✅ released | 2026-12-14 | See below |
| 2b. Server-rendered lists | Products in the HTML, noindex rules | ✅ released | 2026-12-14 | See below. Released |
| 3. Related products | Rotation | ✅ released | 2026-12-14 | See below. Released |
| 4. Category pages | `/category/<slug>`, redirects, menus | ✅ released | 2026-12-14 | See below. Released. Backend 067 went first |
| 5. Tests and release | Test-cases file, build, browser pass | ✅ released | 2026-12-14 | See "Second release" |
| 6. Content | Spec §7 | ⬜ | | Owner. Step-by-step guide with the real products: `PRODUCT_CONTENT_GUIDE.md` in the folder above both repositories |
| 7. Brand pages | `/brand/<slug>` | ✅ released | 2026-12-14 | See below. Released |

## Delivery wording (2026-12-14)

Changed: top banner, home trust bar, product page line, search descriptions (home, shop, product, site default), shop and organisation markup, FAQ, shipping page, terms §6.1, contact "Service Area", and the terms' "last updated" date.

Left as they are: the shop's address and history, the 2–4 day time (stated for Karachi only), and `ProductSchema`, whose delivery price and time are still given for Karachi.

Checks: 1,277 unit tests, type check, lint, production build; browser at 375, 768 and 1440 px on home, shop, product, FAQ, shipping and terms with a stand-in API (no sideways scroll, no old wording).

**Open:** checkout charges the same delivery price in every province, with the same free-delivery amount, until specs 060 / 063 (prices by region) are built.

## 24 products a page (2026-12-14)

- `PRODUCTS_PER_PAGE = 24` (`lib/productsUrl.ts`); was 9.
- The page number is in the address. Page links are real links: they open in a new tab and Back returns to the page left. Page 1 has no number.
- Changing a filter, the sort order or the search text returns to page 1. A number past the end opens the last page.
- Page 2 and on have their own canonical address and "– Page 2" in the title.
- The cards' one-after-another fade is capped at the ninth card, so 24 cards do not take longer to appear.
- Sort order, price range and "in stock" are still not in the address, as before: a reload or shared link keeps the page but not those.

Checks: 1,288 unit tests (11 new), type check, lint, production build; browser at 375, 768 and 1440 px with 70 sample products, and at 375 and 1440 px on the local Docker database (43 products). Cases: [065 test cases](./065-seo-catalogue-discovery-TEST-CASES.md).
One browser step (page 3, then Back, 1440 px) showed no products after 1.5 s in the first run. It did not happen again in 36 repeats.

## Phase 1 (2026-12-14)

| Part | Change |
|---|---|
| Sitemap | Served by `app/api/sitemap/route.ts` through a rewrite; cause and reasons in spec §4.4 |
| Titles and descriptions | `lib/seo.ts`. Checked on the 69 live products: longest title 60, longest description 155 |
| Old addresses | Five product addresses, `/eduiqbal.html`, `/englishislamicbooks.html` (`next.config.ts`) |
| Real address | No canonical in the layout; terms and privacy have their own; a test covers every public page |
| Social picture | `OG_IMAGE_URL` instead of the 404 |
| Product markup | Real SKU; `<` escaped |
| Specifications | In the page from the start |
| Also found | Terms and privacy had the shop's name twice in the title |

Checks: 1,305 unit tests, type check, lint, format; production build with and without an API; local Docker database: a new product reached the sitemap after a cache clear, and with the API down the last sitemap stayed; product tabs in a browser at 375 and 1440 px.

**After release, check on the live site** (the Vercel fault cannot be reproduced locally): `/sitemap.xml` lists `kids-art-drawing-set`; save any product in the admin, open `/sitemap.xml` twice, and its date has changed without a deploy.

## Release (2026-12-14)

Frontend `main` at 5fb7f05, live on Vercel. Checked live, reading only: the sitemap lists all 70 products (`kids-art-drawing-set` included) and 11 categories, and is served by `/api/sitemap`; the five old product addresses each take one redirect; new titles, canonicals and delivery wording are in place; `/products?page=3` shows 22 of 70.

Seen live the same day: a product saved in the admin at 01:42 UTC was in the sitemap with that date, without a deploy (test case S4).

Released with it: the owner's Instagram link change (`iqbalbookdepot.pk`). The e-mails got the same link with the backend release later that day (ab6960d).

## Phases 2b, 3, 4 and 7 (built and released 2026-12-14)

| Part | Where |
|---|---|
| The request for a list, shared by server and browser | `lib/catalogue.ts`, `lib/loadCatalogue.ts`, `lib/listAddress.ts` |
| Category and brand pages | `app/category/[slug]`, `app/brand/[slug]`; both use `ProductsPageClient` |
| Old addresses → category pages (308) | `lib/legacyCategories.ts`, `proxy.ts` |
| Related products | `lib/relatedProducts.ts` |
| Category tree helpers, menus without empty categories | `lib/collections.ts`, `components/header/CategoryBar.tsx` |

Different from the design:

- **There is a loading screen** (`loading.tsx`), so a click answers at once. The 404 and outage checks therefore sit in each `layout.tsx`, above it. Checked: unknown → 404; API down → 500 for a page that is not cached, 200 for one that is.
- **A page number past the end opens the last page** and is noindex, as `/products` already did, instead of a 404.
- **Brand pages are built**: they cost little once the list was shared. Those with fewer than 3 products are noindex.
- The category tree is now cleared by product saves too, because menus and the sitemap follow its product counts.

Checks: 1,341 unit tests, type check, lint, format, production build. On the local database (43 products), following plain links from the homepage without JavaScript reached all 43; the least linked product has 3 links; the sitemap and the indexable lists are the same set. Browser at 375, 768 and 1440 px.

Seen once: at 1440 px, after Next and Back, a click on a subcategory had not opened it after 1.5 s. It did not happen again in 46 repeats; no cause found.

**Release order:** backend 067 first, then the frontend. After it: send the new sitemap in Search Console, and check one old category address, one category page and one brand page live.

## Second release (2026-12-14)

Backend 97dcd5a ("Deploy production" workflow), then frontend 41f51d8 on Vercel. Checked live, reading only: plain links from the homepage reach all 70 products, each with at least 3 links; no page answered anything but 200; old category addresses redirect once; unknown category and brand answer 404; browser at 375 and 1440 px without page errors.

## Sitemap: parent categories (2026-12-14)

Adhesives & Tapes and Books & Reading have 3 products but were missing: a parent was counted by its largest part. `categoryEntries` (`lib/sitemap.ts`) now counts the products a category's page shows, from the product list, each once. A parent's date follows its subcategories' products too, and nothing under a hidden category is listed.
