# Test cases — frontend spec 049 (brands and publishers)

## Automated (2026-11-28)
`vitest`: **35 files, 444 tests passed**. `format:check` and `typecheck` pass, `lint:ci`: 0 errors, 440 warnings
(the cap). `npm run build` passes (it was run again after the last UI change). Backend on the same branch: 74 suites,
1426 tests passed (2026-11-27, local database).

| Suite | Covers |
|---|---|
| `tests/unit/brands-admin.test.tsx` | Name rules; brand choices (hidden ones); `brandId` sent only on change; `/brands` signing and moderator access; product form field, including load failure and retry; admin screen list, empty, error, duplicate and remove confirmation |
| `tests/unit/brands-filters.test.tsx` | Shared links send one filtered request; several categories; sections and counts; ticks written to the address; search box kept; chips and Reset all; unknown, hidden and unreadable brands; a ticked brand with no results stays listed; filter section hidden when choices fail; phone drawer; Show all; redirect and canonical rules |
| `tests/unit/brands-seo.test.tsx` | Structured data for a brand, no brand and a publisher; title and description rules; category sentence (at most five names), its description text, server rendering and when it is shown |
| `tests/unit/internal-signing.test.ts` | `/brands` is a signed public read, in the backend's order |

## Browser checks (2026-11-28)
Local production build of the storefront, local `feat/brand-filters` backend, throwaway copy of the local database.
Browser requests outside `localhost` and Cloudinary images were blocked. Run at **375, 768 and 1280 px**; all passed.
The label change (A9) was made last: A9 was checked at 375px, and the admin and shop runs repeated at 375px.
This machine's clock needed a test-only fix for cache clearing (see Progress, 2026-11-28).

### Shop
| # | Check | Result |
|---|---|---|
| S1 | A shared `?brand=` link sends one product request, already filtered; count matches the API; chip shows the name | ✅ |
| S2 | Filter panel: Category, Brand, Publisher, Price, in that order; counts; Show all opens the long list | ✅ |
| S3 | Ticking writes both brands to the address, asks for no page, sends one product request; a category tick keeps them | ✅ |
| S4 | Reload keeps the selection; Clear all empties the address | ✅ |
| S5 | The lower-case category redirect keeps `brand` | ✅ |
| S6 | An unknown brand is removed from the link, with a notice | ✅ |
| S7 | A search works together with a brand; searching a publisher's name finds its books | ✅ |
| S8 | Category page: sentence in the server HTML and on screen, names in the search description, no brand in canonical | ✅ |
| S9 | Product page: "Brand:" line opens that brand's products; "Publisher:" line; nothing for an unbranded product | ✅ |
| S10 | Structured data: real brand; publisher book is `Product` + `Book` with `publisher`; no brand claimed without one | ✅ |
| S11 | Sitemap has no brand addresses; no sideways scrolling; no page errors | ✅ |

### Admin
| # | Check | Result |
|---|---|---|
| A1 | List shows every brand and publisher; menu entry present | ✅ |
| A2 | Add; a taken name shows the API's reason and keeps the text; a name without letters is refused | ✅ |
| A3 | Rename and change type (the link name stays); keyboard reorder, saved after reload | ✅ |
| A4 | Remove asks first; the entry shows Hidden with Restore; Restore works | ✅ |
| A5 | Product form: No brand first, then Brands and Publishers; saving stores the brand | ✅ |
| A6 | Saving a brand, and removing it, updates the cached product page and filter at once | ✅ |
| A7 | A hidden brand shows as "(hidden)" and survives a save; "No brand" removes it | ✅ |
| A8 | New product form has the field | ✅ |
| A9 | The field's label matches its neighbours on both forms | ✅ |
| A10 | Customer and visitor are sent away; a moderator goes to the dashboard, has no menu entry, and the API returns 403 | ✅ |

Not checked in a browser (unit tests only): empty and failed-to-load states of the admin screen, the product form and
the filter section; a ticked brand with no results; drag and drop by mouse or touch (keyboard reorder was checked).

## Owner checks after release
| # | Check | Result |
|---|---|---|
| O1 | Save a brand on a product: the live product page and filter show it right away | ⬜ |
| O2 | One publisher product passes Google's Rich Results Test | ⬜ |
| O3 | Filters and the admin screen on a real phone, including drag reorder by touch | ⬜ |
| O4 | After some weeks, review brand searches in Search Console | ⬜ |
