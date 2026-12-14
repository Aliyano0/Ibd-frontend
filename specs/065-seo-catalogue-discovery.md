# 065: Better SEO — make every product findable

**Status:** planned 2026-12-14, revised the same day with Search Console data. Released: delivery wording, 24 products a page (D2, D5) and phase 1. Built, not released: phases 2b, 3, 4 and 7. Open: the content checklist (§7, owner). Progress: [065-Progress.md](./065-Progress.md). Backend half: `ibd-backend/specs/067-seo-catalogue-support.md`. Test cases: [065 test cases](./065-seo-catalogue-discovery-TEST-CASES.md).
**Replaces:** item A6 (real category pages) of [046](./046-future-addons.md). **Builds on:** 020, 036 (indexing fixes), 047 (caching), 049 (brands).

## 1. Why, and what Search Console shows

The owner sees some products at the top of Google while others are missing even on page 4. Two sources were used: an audit of the code and the live site (2026-12-14), and the Search Console export for 20 July to 12 December 2026 (`iqbalbookdepot.com-Performance-on-Search-2026-12-14/`).

**Google already knows most of the shop.** 57 of the 69 products in the sitemap have been shown in search, with a typical average position around 7. Monthly impressions grew from 2,557 (August) to 9,242 (November), and 7,900 in the first 12 days of December.

**12 products have never been shown.** They fall into three groups:

| Group | Products | Likely reason |
|---|---|---|
| New | cling-film-12-inches, cling-film-18-inches, indigo-acrylic-varnish, makro-classic-gesso, ctifree-ct-990811-calculator, paper-soap-assorted-colours | Added 2 December or later. Google needs time |
| Address changed | whiteboard, mouse-rat-trap-book | Google ranked the old address (`white-board-size-6by4`: 144 impressions, position 9; `mouse-book`: 71, position 8.5). It is now a 404 with no redirect, so the position was lost |
| Not indexed | mercury-stapler, a4-paper-cutter, oro-inventer-rollerball-pen, artist-brush-set-pack-of-12-piece | 2 to 5 months old. The owner checked on 2026-12-14: not indexed; indexing requested for all four |

**The larger loss is clicks, not positions.** Searches at positions 4 to 10 gave 8,785 impressions and 248 clicks. 155 searches contain "price" (2,038 impressions), but no product title does. (Search Console lists only part of all searches.)

**Correction.** The first version of this spec said missing links between pages were the main cause. The report does not support that: 21 of the 26 products with no link from another page have been shown, with a median position (7.2) close to the well-linked ones (6.4), and they include BLC A4 paper (41 clicks) and the UV money detector (55). The sitemap does that job today. Server-rendered lists are still worth doing, for new products, category pages and less dependence on the sitemap, but they are not expected to move existing products much.

No ranking is promised. Daraz and larger shops compete for most of these searches.

## 2. Findings

### 2.1 Serious

| # | Finding | Evidence |
|---|---|---|
| S1 | Shop and category pages have 0 product links in their HTML | All 49 listing addresses in the sitemap (`/products` and 48 categories). `ProductsPageClient.tsx` starts with an empty list and loads it in an effect through the `getCatalogue` Server Action |
| S2 | If that POST does not run, the page says "0 items found" | Checked in a browser with POST blocked. Whether Googlebot runs it is unknown; the fix removes the question |
| S3 | Page 2 onwards has no address | `Pagination` renders `<button>`; the page number is React state. `/products?page=2` shows page 1 |
| S4 | 26 of 69 products have no inbound link; 4 others have 18 to 22. No clear effect on position so far (§1) | `getProducts({ categoryId, limit: 5 })` on the product page always returns the 5 newest. List in §9 |
| S5 | The live sitemap is stuck at the last deploy (cause found, §4.4) | Every static entry is dated 2026-12-11 10:29. `kids-art-drawing-set`, added about 12-13, is in the shop but not in the sitemap. Past its hour the live file still answers `HIT`, while the homepage goes `STALE` |

| S6 | Five product addresses Google had ranked are now 404s | `white-board-size-6by4`, `mouse-book`, `eco-laser-toner`, `counter-tasbi`, `hot-glue-stick-60qty`. The API accepts a new `slug` on update |
| S7 | Few clicks for good positions | 248 clicks from 8,785 impressions at positions 4 to 10. Titles have no "price", and the price is cut off the description (I6, I7) |

### 2.2 Important

| # | Finding | Evidence |
|---|---|---|
| I1 | Category addresses are built from the **name** (`/products?category=glue%20guns%2Fsticks%20%26%20liquid%20glue`) | Renaming a category in the admin changes its address with no redirect. Old names still shown by Google (`books`, `office`, `art`, `notebooks`, `writing`, `stationery`, `glue sticks & liquid glue`) now open "All Products" |
| I2 | 20 of 48 categories hold no product, yet are indexable and in the sitemap. 13 more hold 1 or 2 | Counts in the live category tree |
| I3 | 19 subcategories are linked from no page | Desktop submenus are drawn on hover, phone submenus on tap |
| I4 | Unknown categories answer 200, indexable, with their own canonical | `/products?category=doesnotexist` |
| I5 | `/terms-and-conditions` and `/privacy-policy` tell Google the **homepage** is their real address | No canonical of their own, so they inherit `canonical: "/"` from `app/layout.tsx`. Any future page that forgets one does the same |
| I6 | Product titles are too long: 63 of 69 over 60 characters (median 73) | ` — Buy Online at Best Price \| Iqbal Book Depot` uses 46 characters on every product |
| I7 | Product descriptions are too long: 66 of 69 over 160 characters (median 243) | Price, stock and delivery come last, so they are the part cut off |
| I8 | The social image address is a 404 | `/opengraph-image.png`; the real one is `/opengraph-image`. Used by the homepage, kits, campaigns and `LocalBusinessSchema` |

### 2.3 Content (owner's work in the admin)

| # | Finding |
|---|---|
| C1 | 37 of 69 products have no brand or publisher set, including names that contain one (Faber Castell, STD, ORO, Dux, Dollar My Eraser) |
| C2 | 66 of 69 products have one photo |
| C3 | Three have almost no description: Hot Glue Gun (3 words), Osaka Tape (8), Oxford Countdown Math (5) |
| C4 | Likely misspellings that miss searches: "Touch Acrylic **Maker**" (Marker), "**Inventer**", "**Triwiter**", and CTIFREE against Citifree. Check against the packaging. **Keep "Fomic Clay"**: people search that spelling (192 impressions) and the page ranks for it |
| C5 | Near-duplicates that compete with each other: the two Casio fx-991ES Plus pages; "Uv money detector light" and "Original UV Light Money Tester" |
| C6 | No product has an approved review, so no stars can show in Google |

### 2.4 Minor

- `sku` in the product markup is the database id, not the product's SKU.
- Specifications are only added to the page when the Details tab is opened, so they are not in the HTML.
- Sitemap dates for static and category pages are the build time, not a real change. Google uses `lastmod` only when it is consistently accurate, and ignores `priority` and `changefreq`.
- `http://www.` takes two redirects to reach the site. Harmless.
- Old site: `/englishislamicbooks.html` still appears in a web search index and is a 404; `/eduiqbal.html` redirects to the homepage, which Google advises against for unrelated targets.

### 2.5 Already good

Products are server-rendered with one `<h1>`, a correct canonical and unique titles; unknown products return 404; product, breadcrumb, shop and FAQ markup is valid JSON; robots.txt does not block Google; private pages are excluded. In a single phone-size lab run layout shift was 0 and the largest paint was 0.5 to 2.0 s. Real-user speed data was not available (PageSpeed quota used up).

## 3. Decisions

| # | Decision | Reason |
|---|---|---|
| D1 | Categories move to **`/category/<slug>`**, flat, also for subcategories | Slugs are unique and no admin screen edits them. Moving a category to another parent does not change its address |
| D2 | Pages are `?page=2`, each with its own canonical; page 1 has no parameter; a page past the end is a 404 | Google's pagination guidance |
| D3 | The first list is rendered **on the server**. Filters keep working in the browser | Fixes S1 and S2 without changing how the shop feels |
| D4 | The category page reads `searchParams` on the server (rendered per request; its data stays cached by tag) | If it were static, `useSearchParams` would push the grid to the browser again and bring S1 back. `/products` already works this way, and one POST per visit disappears |
| D5 | **Numbered pages, 24 products each** (9 today). No endless scroll | 70 products become 3 pages instead of 8; 24 fits 2, 3 and 4 columns. Google does not scroll, so endless scroll would need the numbered pages anyway. Shoppers can reach the footer, return to their place with Back and share a page. Scrolling would also call the server more often (047) |
| D6 | Indexing rule: a category with **3 or more** active products (its subcategories included) is indexed and in the sitemap; below that it is `noindex, follow` and not in the sitemap. It changes by itself as stock is added | Avoids thin pages. **This affects the category page only; each product page is still indexed and can rank** (Osaka Tape is alone in its category and has 23 clicks). Approved by the owner 2026-12-14 |
| D7 | Search, brand, sort, price and multi-category views are `noindex, follow` | Endless near-copies of the same list |
| D8 | Old category addresses redirect permanently (308) in **`proxy.ts`**, from a fixed list: the 48 present names and the 7 old ones (I1). `stationery` goes to `/products` | `app/products/loading.tsx` starts streaming, so a redirect inside the page would answer 200. New categories never had an old address, so the list never grows |
| D9 | Related products rotate, so every product gets links | §4.3 |
| D10 | Not doing: barcodes (owner, 2026-12-14), invented ratings, `priceValidUntil` (kept out on purpose, 054), keyword tags, bulk AI descriptions, a blog | No benefit, or a risk |

## 4. Design

### 4.1 Category page: `app/category/[slug]/page.tsx`

> As built, the 404 and outage checks are in `layout.tsx`, above a loading screen. Differences: [065-Progress](./065-Progress.md).

- Order of work: find the category by slug in the cached tree → `notFound()` if unknown or inactive → read `page` → load the list. **All of it before any Suspense boundary, and with no `loading.tsx` in this folder**, or a 404 goes out as 200.
- If the tree or list cannot be loaded, throw. Do not show "0 items": an outage must not look like an empty category.
- Content: breadcrumb (Home / Parent / Category), `<h1>`, the category's `description` from the admin (all 48 have one), the brand sentence (049 §7), links to subcategories that have products, the grid, page links.
- Title `Calculators Price in Pakistan | Iqbal Book Depot`; page 2 adds `– Page 2`. Markup: `BreadcrumbList` and `ItemList`.
- `ProductsPageClient` is reused by `/products` and the category page. New prop `initialCatalogue: { key, products, pagination, brands }`: when `key` equals the first `apiParamsKey`, state starts from it, `loading` is false and the first request is skipped. The 400 ms minimum skeleton stays for later filter changes only.
- Page links are `<Link href="?page=n">` with Previous and Next. The page number moves from state to the address. Any filter change removes `page`.
- On a category page, ticking brand, price or stock filters that category. Ticking a second category goes to `/products?category=a&category=b`; clearing the category goes to `/products`.
- `/products` gets the same server list and page links. Collections keep their addresses.

### 4.2 Links

- `categoryPath(name)` becomes `categoryPath({ slug })`. Callers: sitemap, product page and breadcrumb, `ProductDetailClient` (3), Footer (4 fixed names → slugs), `CategoryBar` (4), `SearchModal`, `QuickCategoryRow`.
- Submenus are in the HTML from the start, hidden with CSS, so subcategories are linked from every page. Keyboard and tap behaviour stays. Only categories with products are listed.
- Footer: add Calculators, Pencils, Office Registers, Staplers & Punches and School Supplies.
- The breadcrumb and "View all" use the product's **deepest** category instead of whichever comes first.

### 4.3 Related products

`lib/relatedProducts.ts`, a pure function. Take the products of the deepest category (if it has fewer than 5, use the parent) in a fixed order (by id), and show the 4 that follow the current product, wrapping round. Each product is then shown by its neighbours, not just the newest. One cached list serves every product of the category. Out-of-stock products are skipped as targets only when enough others exist.

### 4.4 Sitemap (built 2026-12-14)

**Cause of S5:** a Next.js fault on Vercel ([next.js#99055](https://github.com/vercel/next.js/issues/99055), open, no released fix found). Any route whose address ends in `/sitemap.xml` is handed to Vercel as a plain file, so its refresh time and cache tags are lost until the next deploy. Locally the same build refreshed correctly. An explicit `revalidate` would not have helped: the route already had one hour.

**Fix:** the list is made by an ordinary route, `app/api/sitemap/route.ts`, and `/sitemap.xml` is a rewrite to it. The public address is unchanged. It refreshes hourly and on every product save. Do not move it back to `app/sitemap.ts` until the fault is fixed in a release.

- If products or categories cannot be loaded, the last good sitemap keeps being served. Only a build without an API publishes the static pages alone, and the first refresh fills it.
- `lastmod`: products use `updatedAt`; categories the newest of their products; other pages none. No `priority` or `changefreq`.
- D6 is applied to the sitemap. A category's size comes from the category tree, which may also count inactive products.

### 4.5 Search result text (`lib/seo.ts`, tested)

| | Now | New |
|---|---|---|
| Title | `Barcode Label Roll — Buy Online at Best Price \| Iqbal Book Depot` (64) | `Barcode Label Roll Price in Pakistan \| Iqbal Book Depot` (55) |
| Description | Text, then stock, price, delivery (243) | `Rs. 650, in stock. <first real sentence, cut at a word>. Delivery all over Pakistan.` (155 or less) |

- If the title passes 60 characters, drop the shop name, then a note in brackets, then `Price in Pakistan`. Never cut the product name. (Changed while building: "price" is what people search, and Google shows the shop name beside the result anyway. On the 69 live products, 68 keep the price words.)
- A heading line at the start of a description is skipped, as are labels such as "Product Description:".
- The price follows the sale price, as `ProductSchema` does. Emoji and double spaces are removed from titles only; the shop page is unchanged.

### 4.6 Other fixes

- Remove `canonical` from `app/layout.tsx`; every public page sets its own. A test fails if an indexable page has none.
- Social image: one constant `OG_IMAGE_URL`, used in the five places.
- `ProductSchema`: real `sku`; escape `<` as `KitSchema` does. The same escape in the other schema files.
- Specifications: all three tab panels are in the HTML, inactive ones `hidden`.
- Permanent redirects for the five old product addresses (S6): to `whiteboard`, `mouse-rat-trap-book`, `ecotone-laser-toner`, `tasbih-counter`, `hot-glue-sticks-60qty`. Confirm with the owner that each is the same product.
- `/eduiqbal.html` → the Textbooks category. `/englishislamicbooks.html` → `/product/oxford-salam-islamiyat`, the Islamic title still sold (owner, 2026-12-14).

## 5. Phases

Order changed after the Search Console report: what wins clicks and recovers lost addresses comes first.

| Phase | Scope | Size |
|---|---|---|
| 0 | Search results export | ✅ done 2026-12-14. Still useful: §6 |
| 1 | **Titles, descriptions, redirects and quick fixes:** §4.5, §4.6, sitemap (§4.4 without the new addresses) | S |
| 2 | **Server-rendered lists, numbered pages of 24** on `/products`; `noindex` rules (D7) | M |
| 3 | **Related products** rotation | S |
| 4 | **Category pages**, redirects, menus, footer, breadcrumb, sitemap entries | L |
| 5 | Test cases, production build, browser pass (repeated for each release) | M |
| 6 | **Content (owner):** §7. Start now; it does not wait for code | M |
| 7 | Optional: brand pages for brands with 3 or more products | M |

Release phase 1 on its own and compare clicks after 4 weeks. Category pages are for wider searches: category addresses have very few clicks today, and "scientific calculator price in pakistan" (181 impressions, position 10) is the kind of search one could answer. Backend 067 must be live before phase 4.

## 6. Still needed from Search Console

1. **Indexing → Pages:** export "Crawled – currently not indexed", "Discovered – currently not indexed" and "Not found (404)". The last one shows any other lost addresses.
2. **URL Inspection** again, about 2 weeks after 2026-12-14, for the four products whose indexing was requested (§1). If one is still not indexed, note the reason Google gives.

| Search Console says | Meaning | Main fix |
|---|---|---|
| Discovered, not indexed / unknown | Google has not fetched it | Phase 2, request indexing |
| Crawled, not indexed | Google saw it and was not convinced | Description, photos |
| Indexed, position 30+ | Competition or weak match to the search | Titles, content, reviews |

## 7. Phase 6: content checklist for the owner

1. Set the brand on products that have one (C1).
2. Fix spellings (C4). A product's address does not change when its name does.
3. Write real descriptions for the three thin products, then the products that sell most: what it is, size, pack quantity, who uses it, what is in the box. Own words, not the supplier's.
4. Put the words people search in the name: brand, type, model, size or quantity. "Osaka PVC Tape 2 inch" rather than "Osaka Tape" (use the true size).
5. Three photos for best sellers: front, back or label, in use.
6. Merge or clearly separate the near-duplicates (C5).
7. Ask for reviews after delivery (053 links already exist).
8. Keep the Google Business Profile current, with the website link and product photos. Check whether Merchant Center free listings are available for a shop in Pakistan.

## 8. Done when

| Check | Now | Target |
|---|---|---|
| Product links in the HTML of `/products` | 0 | 24 |
| Products reachable from `/` through plain links, JavaScript off | not all | all |
| Products with no inbound link | 26 | 0 |
| A new product appears in the sitemap | next deploy | within 1 hour |
| Empty categories in the sitemap | 20 | 0 |
| Titles over 60 / descriptions over 160 characters | 63 / 66 | only where the name alone is too long / 0 |
| Pages whose canonical is wrongly the homepage | 2 | 0 |
| Old product addresses (S6) | 404 | one redirect to the present product |
| Old category address | 200 | one 308 to the new address, 200 there |

Tests: unit tests for the title, description, related and redirect helpers; a crawl script that starts at `/` on the production build with JavaScript off and must reach every active product; browser pass at 375, 768 and 1440 px covering filters, back button, shared links and empty, unknown and out-of-range pages.

**After release:** resubmit the sitemap; request indexing for the 12 products in §1; compare Search Console at 2, 4 and 8 weeks. Baseline (20 July to 12 December): 718 clicks, 29,814 impressions. Compare click rate at similar positions, not only totals, since traffic is growing anyway.

## 9. The 26 products with no inbound link

Kept for the crawl test. This is not the list of products missing from Google; that is in §1.

a4-paper-blc-70g, a4-paper-cutter, apex-poster-colour-pack-of-12, binding-adhesive-tape, cling-film-12-inches-pvc-food-wrap, ecotone-laser-toner, holographic-decorated-sheet-sheet-pack-of-96sheet, hot-glue-gun, k-c-r-carbon-paper-pack-of-100-sheet, kids-wish-fomic-clay, m-g-writing-pencil, mercury-stapler, money-tester-pen, mouse-rat-trap-book, oro-ink-remover-pack-of-10, paper-tray-3-step, quran-cover-box, sany-ink-remover-pack-of-10, snow-spray, spending-bag, sticky-notes, tasbih-counter, uv-light-money-tester, uv-money-detector-light, water-magic-book, whiteboard

## 10. Risks

- **Changing category addresses** can move their positions for some weeks. Permanent redirects do not lose link value according to Google; keep them indefinitely. Little is at stake, since these pages show Google no products today.
- **Vercel usage (047):** crawlers will open more pages. Data stays cached and each shop visit saves one function call. Compare usage a week after release.
- **More products per page on phones:** images stay lazy apart from the first row; check the largest paint at 375 px.
- **Filters and the back button** (049) are the likeliest thing to break; their tests must pass unchanged where behaviour is meant to stay.

## 11. Owner decisions (2026-12-14)

1. Search Console export provided.
2. Categories with fewer than 3 products are kept out of Google; their products are not affected (D6).
3. "Price in Pakistan" in titles: yes. The shop now delivers all over Pakistan; the site's wording was changed the same day (see 065-Progress).
4. The old Islamic books address leads to Oxford Salam Islamiyat (§4.6).
5. No barcodes.
6. Page style: the owner asked; numbered pages of 24 recommended (D5).
