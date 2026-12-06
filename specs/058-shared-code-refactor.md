# 058 — Shared code instead of repeated code (storefront)

**Status:** all eight steps built 2026-12-07 (planned 2026-12-03, started 2026-12-06), on branch `refactor/shared-code`, not pushed. What each step ended up sharing, where the plan was narrowed and why, is in the Progress file; decisions in §6, state in [058-Progress.md](./058-Progress.md), test cases in [058-shared-code-refactor-TEST-CASES.md](./058-shared-code-refactor-TEST-CASES.md). Backend half: `ibd-backend/specs/061-shared-code-refactor.md`.

## 1. Why

The audit in storefront spec 057 §3 found **9,826 of 47,426 meaningful lines (20.7 %) in repeated blocks** of 8 or more
lines. A price, badge or form fix today has to be made in two to four places, and one is usually forgotten. The shared
price logic already exists (`lib/saleDisplay.ts` `cardPriceView`, `lib/badges.ts`); what is repeated is the markup and
the small state around it.

## 2. Rules for every step

- **Looks and behaves exactly the same.** Before each step, screenshots of every affected page at 375, 768 and 1440 px;
  after it, the same screenshots must match pixel for pixel (Playwright image comparison), plus the existing browser
  journeys (guest checkout, sign-in, admin).
- One step = one commit; `npm run build`, typecheck, lint and all unit tests green before the next.
- Server and client boundaries stay where they are: shared pieces used by server components stay server components;
  nothing new is sent to the browser.
- **Owner approval before each customer-facing step** (storefront `CLAUDE.md`: ask before breaking changes). Admin-only
  steps can follow the plan once it is approved.

## 3. Steps

Line numbers are where the repeated blocks start in each file (2026-12-03).

| # | Repeated code | Shared piece | Size | Risk |
|---|---|---|---|---|
| F1 | Three product cards: `components/ProductCarouselCard.tsx` (234 lines), `ProductGridCard.tsx` (225), `ProductListCard.tsx` (200). Same imports, same image fallback state, price view, badges, rating row, wishlist and add-to-cart buttons; only the layout differs | `components/product-card/`: `useProductCard(product)` (price view, badges, rating, image fallback, `useNow`) and small parts (`CardImage`, `CardPrice`, `CardBadges`, `CardActions`). Each card becomes a layout of those parts | about 350 lines | Medium: on the home page, listings and campaign pages. Image comparison at 3 widths, including sale and out-of-stock products |
| F2 | Auth pages: password field with show/hide (`register` 276–343 ↔ `reset-password` 182–248, and in `login`), the error box and the card frame (`login` 404–516 ↔ `register` 402–534; `forgot-password` shares the frame) | `components/auth/`: `PasswordField` (show/hide, `aria-label`, autocomplete), `AuthCard`, `FormError` | about 300 lines | Medium: sign-in and sign-up. Browser journeys for all four pages, keyboard only and with a screen-reader name check |
| F3 | Product page and quick view: `app/product/[slug]/ProductDetailClient.tsx` (1,185 lines) and `components/product/QuickViewModal.tsx` (611). Variant picking (PDP 279–379 ↔ quick view 75–198), gallery and quantity (418–449 ↔ 255–286), add to cart (812–834 ↔ 493–515) | **Built as:** `hooks/useVariantSelection.ts` plus `parseVariantAttributes`, `chosenVariantProps` and `optionRequired` in `lib/variantOptions.ts`; the quantity controls and galleries differ in design and stay apart. (Planned: `hooks/useVariantSelection.ts`, `components/product/VariantPicker.tsx`, `QuantityStepper.tsx`, shared add-to-cart handler.) | about 250 lines | **High**: variant choice drives the price and the cart line. Done last among customer steps, with the variant cart tests (spec 053) and a browser order of a product with options |
| F4 | Legal pages: `app/privacy-policy/page.tsx` and `app/terms-and-conditions/page.tsx`, same page frame and table of contents (privacy 590–644 ↔ terms 710–764, both headers) | `components/legal/LegalPage.tsx` (title, updated date, contents list, sections) | about 120 lines | Low (static) |
| F5 | Order details for customers and admin: `app/(protected)/user/_tabs/AccountShell.tsx` (2,397 lines) and `app/admin/orders/page.tsx` (1,870). Order number with copy button (AccountShell 1038–1116 ↔ admin 1213–1358), status badges and timeline, item rows, totals | **Built as:** `hooks/useCopyToClipboard.ts` (six places) and `customerStatusBadge` in `lib/orderStatus.ts`; the item rows, order-ID cards and timelines are different designs on the two sides and the identical parts were already shared. (Planned: `components/orders/`: `OrderNumberCopy`, `OrderStatusBadge`, `OrderItems`, `OrderTotals`.) | about 250 lines | Medium: the customer and admin views must keep their different actions; only display parts are shared |
| F6 | Admin product create and edit: `app/admin/products/new/page.tsx` and `[id]/page.tsx` (form sections 288–340 ↔ 407–455 and others) | `components/admin/product-form/BadgePicker` plus toggles and the flag mapping in `lib/adminProductForm.ts` (the save logic stays per page). Whole form sections were dropped: the two pages are laid out differently | about 120 lines | Medium: the spec 059 F-01 bug (`locallyManufactured` cleared on save) came from these two forms drifting apart |
| F7 | Admin category trees: `CategoryTreeWithDragDrop.tsx` and `CategoryTreeWithInlineEdit.tsx` (expand, focus and rename state: 64–111 ↔ 36–83; rows 196–279 ↔ 223–269) | `hooks/useCategoryTree.ts` and shared row parts (built as `components/admin/category-tree/CategoryTreeParts.tsx`; a single `CategoryRow` was dropped because the two rows differ in layout) | about 100 lines | Low (admin) |
| F8 | Admin deal forms and previews: `components/admin/deals/` (quantity, spend and kit forms; sale and quantity previews) | Shared `DealDateRange`, `PreviewFrame`, `StalePreviewNote`, and the existing `CampaignWindowFields` and `FormActions` used by the sale form too (a `DealStatusField` was dropped: nothing repeats it) | about 100 lines | Low (admin); spec 057/054 deal tests |

## 4. Order and effort

F4 → F7 → F8 → F6 → F1 → F2 → F5 → F3. Low-risk steps first to settle the method (screenshot comparison, commit size);
customer-facing ones after, the variant picker last. About 4 to 5 days in total.

## 5. Planned checks (test-case file written when each step is built)

- Unit tests for every new hook (`useProductCard`, `useVariantSelection`, `useCategoryTree`) written against today's
  behaviour first.
- Screenshot comparison of each affected page at 375, 768 and 1440 px: no pixel difference.
- Browser journeys from spec 056: guest checkout, customer sign-in, admin orders and products, review link.
- Build, typecheck, lint (no new warnings), all unit tests.
- First-load JavaScript per route from `next build`: not larger after any step.

## 6. Owner decisions (2026-12-06)

1. **Start now**, before the droplet move. The work stays on `refactor/shared-code`; nothing is released until the owner says so.
2. **Ask before each customer-facing step** (F1, F2, F5, F3). The legal pages and admin steps (F4, F7, F8, F6) follow the plan.

## 7. To discuss (noticed during backend spec 061, not changed)

Backend list with evidence: `ibd-backend/specs/061-shared-code-refactor.md` §9. The storefront side:

| # | What | Where | Suggestion |
|---|---|---|---|
| D7 | **Deferred 2026-12-07** (backend spec 061 §11). A product with the `inStock` flag off but stock in the count shows an "Out of Stock" badge next to "In Stock", with the add-to-cart buttons on (seen on the local `hot-glue-gun`, 375 px) | `app/product/[slug]/ProductDetailClient.tsx`: the badge reads `inStock`; the label and the buttons read the stock count | After the owner decides which one rules, read one value in all three places. Fits step F3 |
| D1 | `getDashboardStats` is not called by any page, and its start date is refused by the API | `app/actions/admin.ts` | The endpoint now accepts plain dates (backend spec 061 §9 D1), so the action works if a page ever needs it. Remove it only if the owner wants |
| — | `generateSalesReport` and `generateCustomerReport` are not called by any page. The API now takes their dates (backend spec §8) | `app/actions/admin.ts` | Build a reports screen, or remove the actions |
