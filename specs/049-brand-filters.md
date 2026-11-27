# 049 — Brands and publishers (storefront and admin)

Backend side: `ibd-backend/specs/052-brand-filters.md` (decisions, data model, API) ·
Progress: [049-Progress.md](./049-Progress.md)
Branch: `feat/brand-filters`, cut from `chore/foundation-ci-lint-deps`. Merge after spec 048; deploy after backend 052.

## 1. Rules that apply
- All API calls go through Server Actions.
- Every screen works from 375px wide upwards.
- Read the Next.js docs in `node_modules` before writing Next.js code.
- `app/products/ProductsPageClient.tsx` is CRLF; keep it that way.

## 2. Plumbing
- Types: `Brand`; `brand` on `Product`; `brandId` on the create and update payloads.
- `app/actions/brands.ts`: public options (cached, tag `catalog`) and admin actions (never cached).
- `lib/internal-signing.ts`: add `/brands` to `SERVICE_GET_PREFIXES` (same list as the backend). The cached read is
  signed without a timestamp; add no per-request headers.
- `lib/cache.ts`: a successful write to `/admin/brands…` clears `catalog` at once.
- If the options request fails, the filter section is hidden and the rest of the page works.

## 3. Admin
### 3.1 `/admin/brands` (admin only)
- Menu entry next to Categories. Not added to the moderator pages.
- List: name, type (Brand or Publisher), number of products, visible or hidden.
- Add, rename, change type, reorder, hide, restore and remove. Reorder works like categories (drag and drop) and
  also by keyboard.
- Remove asks for confirmation and says the product links are kept and the brand can be restored.
- Loading (shared skeleton), empty, error and "name already used" states. On phones, rows stack without sideways
  scrolling.

### 3.2 Product forms (new and edit)
- One optional field, **Brand / Publisher**, with "No brand" first, then Brands and Publishers in separate groups.
- Hidden brands are not offered. A product's current hidden brand is shown as "(hidden)" and survives a save.
- If brands cannot be loaded, saving the form must not clear the product's brand.

## 4. Filter panel (`/products`)
- A **Brand** section and a **Publisher** section after Category, each shown only when it has options.
- Checkboxes with counts; several can be ticked; works on All Products and within categories.
- Counts follow the other filters. A ticked option with no results stays visible so it can be unticked.
- Ticked brands show as removable chips, like the other active filters. "Reset all" clears them.
- A long list is collapsed behind "Show all". The phone filter drawer has the same sections.
- No brand on product cards, and no brand buttons above the products.

## 5. Shareable links
Form: `/products?category=pens&brand=dollar,piano`.

The current code needs three changes first:
1. **`proxy.ts` drops other parameters** when it lower-cases `?category=`. The redirect must keep all of them.
2. **Ticking a category does not change the address.** The URL sync resets categories from the address, so writing
   only `brand` would untick the shopper's category. Category and brand selections must both be written to the
   address, which then holds the truth for them. One category keeps today's form; several repeat the parameter
   (`category=pens&category=pencils`). `page.tsx` metadata must accept a repeated parameter (canonical `/products`
   when there is more than one).
3. **"Reset all" leaves the address as it was.** It must clear these parameters.

- Update the address with `window.history.replaceState`, not `router.replace`, so a tick does not make a new server
  request (each one is a Vercel function call). Confirm against the bundled Next.js docs.
- Opening a shared link sends one product request, already filtered (keep the spec 047 fix).
- An unknown or hidden brand in a link is removed, with a short notice, as for unknown categories.
- `collection` and `search` keep working together with `brand`.

## 6. Product page
- "Brand: Casio" or "Publisher: Oxford", linking to `/products?brand=casio`. Nothing is shown without a brand.

## 7. SEO
- **No brand pages and no brand URLs in the sitemap.** A `?brand=` address keeps the canonical address of its
  category, collection or All Products, so Google is unlikely to list it separately.
- Product title: add the brand in front only when the name does not already contain it.
- Product description: name the brand or publisher early, only when the opening text does not.
- Product structured data: **today every product says the brand is "Iqbal Book Depot".** Use the product's brand;
  leave `brand` out when there is none. For publishers, describe the item as a book with a `publisher` and no
  `brand`; check this against Google's current documentation and the Rich Results Test before relying on it.
- Category pages: the search description names up to five of the category's brands, and the page has one plain
  sentence naming them. The sentence is rendered on the server, so it is in the HTML, and it is **not** a set of
  links or buttons (brands are chosen in the filters only).
- None of this guarantees a ranking. Review real queries in Search Console after release.

## 8. Phases
1. Plumbing and admin (§2, §3).
2. Filter panel and shareable links (§4, §5).
3. Product page and SEO (§6, §7).
4. Browser checks against the local backend and local database only: 375px first, then tablet and desktop; no
   horizontal overflow; filters, links, empty and hidden states; admin and moderator access.

Each phase: tests, `format`, `lint:ci`, `typecheck`, `npm run build`, then update
[049-Progress.md](./049-Progress.md). Write `049-brand-filters-TEST-CASES.md` after implementation.

## 9. Out of scope
Logos, brand pages, brands on product cards, saving price, rating or stock filters in the address.
