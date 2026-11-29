# 049 — Progress: brands and publishers (storefront and admin)

Spec: [049-brand-filters.md](./049-brand-filters.md) · Backend: `ibd-backend/specs/052-Progress.md`

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-27 | |
| 1. Plumbing and admin | Spec §2, §3 | ✅ done | 2026-11-27 | 409 tests pass locally; browser checks are in phase 4 |
| 2. Filter panel and shareable links | Spec §4, §5 | ✅ done | 2026-11-27 | 431 tests pass locally; browser checks are in phase 4 |
| 3. Product page and SEO | Spec §6, §7 | ✅ done | 2026-11-27 | 444 tests pass locally; Rich Results Test is an owner check after release |
| 4. Browser checks and test cases | Spec §8 | ✅ done | 2026-11-28 | 375, 768 and 1280px passed; [test cases](./049-brand-filters-TEST-CASES.md) |
| 5. Deploy | After backend 052 | ✅ deployed 2026-11-29 | 2026-11-29 | Merge `751c784`, CI run 46295327903 green; Vercel deployed; `/`, `/products`, `/track-order` answer 200 |

## 2026-11-27
- Branch `feat/brand-filters` created from the CI-passed foundation branch.
- Spec written.
- Merged the foundation branch into this branch (both repos) before starting; backend after the merge: 1426 tests pass.
- Phase 1: brand types, server actions, `/brands` signed and `/admin/brands` clearing the catalogue cache, the
  `/admin/brands` screen with its menu entry, and the Brand / Publisher field on both product forms.
- "Hide" and "Remove" are one action: the API's delete only hides, so the screen has one **Remove** button (with the
  confirmation) and **Restore** on hidden entries.
- The product form sends `brandId` only when the choice changed, so a form that could not load brands, or an API
  without them, never clears a product's brand.
- Phase 2: category and brand selections are read from the address and written with `history.replaceState` (the
  bundled Next.js docs, "Native History API"), so a tick asks for products only, not for the page. The page number
  resets when the selection changes. Only a visit the page did not write takes the address's search text.
- Products and brand choices come from one Server Action (`app/actions/catalogue.ts`): one function call per filter
  change, both reads cached with the catalogue.
- Two older faults went with the change: ticking a filter after a visit no longer drops the price from the request
  while the slider still shows it; and the redirect to lower-case categories keeps the other parameters.
- "Reset all" also removes `search` from the address, because it empties the search box. `collection` stays.
- Phase 3: "Brand:" or "Publisher:" line on the product page; brand in the page title only for brands and only when
  the name lacks it; brand or publisher at the start of the search description when its opening lacks it; structured
  data names the real brand (the fixed "Iqbal Book Depot" brand is gone; it stays the seller).
- Publisher products are marked `["Product", "Book"]` with `publisher` and no `brand`. Google's merchant listing
  guide (read 2026-11-27) says to co-type a book with Product; the pages read do not mention `publisher`, which is a
  schema.org Book property. **Check one publisher product in the Rich Results Test after release.**
- The category sentence is written on the server and shown only while that one category is the ticked one, because
  ticking no longer reloads the page.

## 2026-11-28
- Browser checks passed on a local production build, local backend and a throwaway database copy.
- One fix from the screenshots: the Brand / Publisher label now matches the labels of the form it is in.
- **Cache clearing failed at first, because of this test machine.** After an admin save the cached product page stayed
  old although the database and API had the new brand. Next.js stamps a cached page with `Date.now()` and a cleared
  tag with `performance.timeOrigin + performance.now()`; here the two clocks drift apart (2.7 s in a 20 s
  measurement), so a clear can look older than the page. With a test-only preload that makes both use one clock, the
  same steps passed. The app code was not changed. Production on Vercel uses a different cache and was not tested for
  this; check O1 after release.

