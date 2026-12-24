# 069: Being found for "stationery store near me", and category pages hidden from Google

**Status:** written 2026-12-17. The owner approved P1 (option C), P2, P3 (option B), P4 and P6 (option B) on 2026-12-24; built the same day on the local branch `feat/local-search-contact`, not released. P5 and P7 to P10 are not built. Progress: [069-Progress.md](./069-Progress.md).
**Follows:** [065](./065-seo-catalogue-discovery.md), which moved categories to their own pages. If P1 is approved, it replaces 065's decision D6.
**Sources:** the live site, read only, on 2026-12-17 (140 addresses, JavaScript off); the code; the Search Console export for 20 July to 12 December 2026; Google's own guidance (§9).

## 1. The reported problem

> Categories live behind addresses like `/products?category=notebooks` instead of clean keyword pages, and that blocks "stationery store near me" searches.

**The first half was true until 2026-12-14 and is fixed.** Checked live:

| Address | Today |
|---|---|
| `/products?category=notebooks` | One permanent redirect (308) to `/category/notebooks-registers` |
| `/products?category=pens`, `calculators` | Same, to `/category/pens`, `/category/calculators` |
| Links to `?category=` addresses in the pages' HTML | None |

**The second half does not follow.** Google says words in an address have "hardly any effect" on ranking. "Near me" results depend mainly on the Google Business Profile: how well it matches the search, how far the shop is from the person, and how well known it is. No address change can win them.

The check did find two real problems behind the complaint:

1. **The page that `?category=notebooks` now leads to is hidden from Google** (P1).
2. **The site tells Google the shop is 5 km from where it really is** (P2).

## 2. What people search

| Searches | Different searches | Impressions | Clicks | Average position |
|---|---|---|---|---|
| "near me" / "nearby" | 59 | 198 | 0 | 7.1 |
| of which "stationery shop near me" | 1 | 31 | 0 | 16.3 |
| of which "book shop near me" | 1 | 16 | 0 | 1.9 |
| with "Karachi" or "Landhi" | 17 | 96 | 2 | 11.3 |

Search Console lists only part of all searches, so the real numbers are higher.

- The shop does much better for "book shop near me" than for "stationery shop near me". The profile's main category may be "Book store". The owner can check this (§5).
- About 500 impressions are for other shops with the same name (Toba Tek Singh, Sargodha, Lahore, Gulberg). Naming Karachi in the homepage title helps people tell them apart.

## 3. Findings on every type of page

| # | Page | Finding | Weight |
|---|---|---|---|
| P1 | 16 linked category pages | `noindex`, because they hold 1 or 2 products (065 D6) | **High** |
| P2 | Shop location in the page data | 24.8514, 67.2168. The Google Maps pin is 24.83198, 67.17190: **5.0 km away** | **High** |
| P3 | No contact or store page | "Contact us" goes to a block on `/about`, without a map. `/contact` is a 404. The shop's location data is on `/about` only | **High** |
| P4 | Homepage | Title does not say Karachi and is 67 characters; description is 214, so it is cut | Medium |
| P5 | `/products` | Title 75 and description 233 characters. 1,437 impressions, 16 clicks (1.1%) | Medium |
| P6 | Category texts | Most have one short line, such as "All kind of office use registers." | Medium |
| P7 | `/products?collection=featured` | Still a query address and indexed. Lists 62 of the 70 products, so it nearly copies `/products`. 95 impressions, 0 clicks | Low |
| P8 | Address and hours | The About page words the address differently from the footer. "Mon – Sun: 10am – 10pm" is followed by "Friday: 12pm – 6pm" | Low |
| P9 | Brand pages | Only Casio and Dollar are indexed. Most brand pages are linked from one page only | Low |
| P10 | `/kits` | No kits on offer, yet the empty page may be indexed. Nothing links to it | Low |

**No action needed:**

- All 70 product pages are indexable, with their own title and correct canonical.
- FAQ, shipping, terms and privacy pages are fine. Cart, account and order tracking are hidden on purpose.
- `/products?brand=…`, `?search=…` and unknown categories are `noindex`, as they should be.

### P1 in numbers

These are the old category addresses, grouped by what happens to the page they lead to now:

| New page | Impressions | Clicks |
|---|---|---|
| Indexed | 1,493 | 5 |
| **Hidden (`noindex`)** | **640 (29%)** | **6 of 12** |
| Empty category | 62 | 1 |

Most affected: A4 Paper (135 impressions, 3 clicks), Spiral Notebooks (126, 2), Paper Products (126), Notebooks & Registers (100). When D6 was chosen, the spec said little was at stake. These figures show the cost was higher than stated.

## 4. Fixes to choose from

✅ marks the recommended option.

### P1. Categories with 1 or 2 products

| Option | What happens | For | Against |
|---|---|---|---|
| A | Keep the rule of 3 | No work | Half of the category clicks stay at risk |
| B | Index every category with a product | Simplest | Near-copies: A4 Paper and Photocopy Paper both show the same single product |
| **C ✅** | Index with 3 or more products, **or** with 1 or 2 products and a text of at least 40 words in the admin | Only useful pages get in. The owner decides by writing the text. Uses the existing description box | The owner must write the texts |

**Do this first, with no code:** tick **Notebooks & Registers** as an extra category on the four registers (attendance, cash book, ledger, stock). They are only in Office Registers today. The category then holds 6 products and passes the present rule, so the page behind `?category=notebooks` opens to Google.

With C, write a text for only one of two categories that show the same products: Spiral Notebooks, not its parent; A4 Paper, not Photocopy Paper.

### P2. Shop location in the page data

One sensible fix ✅: use the Maps pin. Take address, phone and hours from `lib/business.ts` instead of a second copy. Use the types `BookStore` and `OfficeEquipmentStore` (there is no `StationeryStore` type). Give `Organization` and the shop the same `@id`, so Google sees one business.

### P3. A page for the physical shop

| Option | What happens | For | Against |
|---|---|---|---|
| A | Only add the shop's data to the homepage | Smallest | No page answers "stationery shop in Landhi" |
| **B ✅** | One real page at **`/contact`**: address, map, directions, hours, phone, WhatsApp, shop photos, what is sold, areas nearby in one sentence | Useful to customers, and a good target for local searches | Needs 2 or 3 real shop photos |
| C | A page for each area (Korangi, Malir, Shah Faisal…) | More keywords | **Do not do this.** Google lists such pages as "doorway abuse", and it can remove a site from search |

### P4 and P5. Titles and descriptions

| Page | Proposed title | Proposed description |
|---|---|---|
| `/` | Iqbal Book Depot \| Stationery & Book Shop in Karachi (52) | Stationery and book shop in Landhi 6, Karachi, since 1975. Pens, registers, art and office supplies, with delivery all over Pakistan. (133) |
| `/products` | Stationery Online in Pakistan \| Iqbal Book Depot (48) | Pens, registers, calculators, art and office supplies with prices. Order online from Iqbal Book Depot. Delivery all over Pakistan. (130) |
| `/contact` | Stationery & Book Shop in Landhi, Karachi \| Iqbal Book Depot (60) | Visit Iqbal Book Depot in Landhi 6, Karachi: address, map, opening hours, phone and WhatsApp. Stationery, books and office supplies since 1975. (143) |

Options: **A ✅** change all three · B change `/products` only and leave the homepage, which ranks well for the shop's name.

### P6. Category texts

| Option | What happens |
|---|---|
| A | The owner writes 40 to 80 words for each category in Admin → Categories |
| **B ✅** | Claude drafts the first eight from the real products; the owner corrects and pastes them |
| C | AI texts for all 48 categories, unchecked. Not recommended: thin, repeated text is what `noindex` was guarding against |

First eight: Notebooks & Registers, Spiral Notebooks, A4 Paper, Office Registers, Adhesives & Tapes, Books & Reading, Art Supplies, Writing Instruments.

### P7. Collections

| Option | What happens |
|---|---|
| A | Leave as they are |
| **B ✅** | Featured and New Arrivals become `noindex, follow`. Locally Made (4 products, a list of its own) stays. Addresses do not change |
| C | Clean pages at `/collections/<name>` with redirects. More work for lists nobody searches by name |

### P8 to P10. Small fixes

- **P8 ✅** One address everywhere, spelled as on the Google profile. Hours read "Sat – Thu: 10am – 10pm, Friday: 12pm – 6pm".
- **P9 ✅** Brand names in the category sentence ("Our Pens range includes these brands: Dollar") become links. The rule of 3 stays for brands.
- **P10 ✅** `/kits` is `noindex` while it has no kits.

## 5. Google Business Profile (owner, no code)

For "near me" searches this matters more than everything in §4.

1. **Main category:** "Stationery store", if Google offers it. Add "Book store" and "Office supply store" as extra categories.
2. **Website link:** `https://iqbalbookdepot.com/?utm_source=google&utm_medium=organic&utm_campaign=gbp`. Search Console will then show visits from the profile separately. The export has a separate `http://` homepage line (1,933 impressions, 44 clicks), which may be the present profile link.
3. Address, phone, hours and holiday hours identical to the website.
4. Photos: shop front, inside, shelves, best sellers. Add new ones regularly.
5. Add the main products or categories, if the profile offers that section.
6. Ask customers for Google reviews and answer them. The site shows 4.6 from 95 reviews. Never pay for or write one.

Distance cannot be changed: someone in Clifton will normally see shops in Clifton first.

## 6. Packages

| Package | Contains | Code | Expected effect |
|---|---|---|---|
| 1. Owner only | §5, plus the four registers (P1) | None | Best result for the least work, but the wrong location stays |
| **2. Recommended ✅** | Package 1 + P1 C, P2, P3 B, P4/P5 A, P6 B, P7 B, P8 to P10 | Small to medium, storefront only | Fixes every finding |
| 3. Full | Package 2 + collection pages (P7 C) and an "All brands" page | Medium | Little more for search |

### Build order for package 2

| Phase | Scope | Size |
|---|---|---|
| 1 | Location data, address and hours (P2, P8); titles (P4, P5) | S |
| 2 | Category rule (P1 C), collections, brand links, kits (P7, P9, P10) | S |
| 3 | `/contact` page (P3 B): footer link, sitemap, FAQ link | M |
| 4 | Drafts of eight category texts (P6 B); the owner pastes them | S |
| 5 | Test-cases file, production build, browser pass at 375, 768 and 1440 px, release | S |

§5 and the four registers need no release and can be done today.

### Notes for building

- P1 C: one helper in `lib/sitemap.ts`, used by both the category page and the sitemap, so they cannot disagree. Count the words of `category.description`. The API has no length limit on it.
- A description of 40 to 80 words shows under the heading. On phones, show three lines and "Read more", with the whole text in the HTML.
- `/contact`: keep the `#contact` block on `/about`, since old links use it. Reuse `VisitStore`; its map address is already allowed in `lib/csp.ts`.
- Backend, one line: add `contact` to `RESERVED_SLUGS` in `campaign.service.ts`. The fixed page would win over a campaign anyway.
- No database change and no changed addresses.

## 7. Questions for the owner

1. Which package: 1, **2** or 3?
2. May 065's rule of 3 change to P1 option C?
3. What are the exact address and main category on the Google profile? The website will copy the address.
4. Can you send 2 or 3 photos of the shop, outside and inside?

## 8. Done when

| Check | Now | Target |
|---|---|---|
| `/category/notebooks-registers` | `noindex`, 2 products | Indexable, in the sitemap |
| Distance between the page data and the Maps pin | 5.0 km | 0 |
| Shop data on `/` and `/contact` | `/about` only | Both, one `@id`; no errors in Google's Rich Results Test |
| `/contact` | 404 | 200, linked from every footer, in the sitemap |
| Titles over 60 and descriptions over 160 characters on `/` and `/products` | Both pages | None |
| A category is indexable exactly when it is in the sitemap | Yes | Still yes (unit test) |
| Category with 1 product: 39 words, 40 words | Both hidden | Hidden, indexed (unit test) |

**After release:** request indexing for `/contact`, Notebooks & Registers, Spiral Notebooks and A4 Paper. Compare "near me", "Karachi" and category pages after 4 and 8 weeks with §2 and §3.

No position is promised. 065 has been live for three days, so its effect cannot be judged yet. Compare page by page, because the two changes overlap in time.

## 9. Google's guidance used

- [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide): words in an address have "hardly any effect" on ranking.
- [Improve your local ranking](https://support.google.com/business/answer/7091?hl=en): relevance, distance and popularity; more reviews can help.
- [Spam policies](https://developers.google.com/search/docs/essentials/spam-policies): pages aimed at regions or cities as doorway abuse.
- [Local business data](https://developers.google.com/search/docs/appearance/structured-data/local-business): the most specific type, and coordinates with at least 5 decimals.
