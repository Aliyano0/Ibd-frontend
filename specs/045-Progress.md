# 045 — Progress: UX fixes, batch 1

Spec: [045-ux-fixes-batch-1.md](./045-ux-fixes-batch-1.md)

| Phase | Scope | Status |
|---|---|---|
| 1 | Content & consistency (delivery 2–4, tab titles, legal layout, price format, manifest) | ✅ done 2026-10-11 · `formatRs`, Terms/Privacy layout and manifest icons are in `main`; delivery text is in `lib/business.ts` |
| 2 | Accessibility (`<main>`, control names, headings, tap targets, WhatsApp button) | ✅ done 2026-10-11 |
| 3 | Mobile UX (two-column /products, product page, cart, checkout, track-order help) | ✅ done 2026-10-11 · two-column grid in `ProductsPageClient`, sticky PDP bar, cart/checkout/track-order changes all in `main` |
| 4 | Short order numbers `IBD-AB000` (backend + frontend + emails) | ✅ done 2026-10-11, live · `lib/orderNumber.ts`, backend spec 046 `displayNumber`, short numbers in emails and both order screens |
| 5 | Gift wrap option, Rs. 200 (backend + frontend) | ✅ code done 2026-10-11, merged · `GiftWrapLine`, admin Features page, backend spec 047; production switch is **off** (`GET /store-settings` → `giftWrap: false`), so this is not live |
| 6 | Admin: shell + every dashboard improvement + orders/products polish | ✅ done 2026-10-12 · `/admin` shell, `MODERATOR` role, dashboard, role-aware navigation; small deferrals remain in spec §8.5 |

All six phases were built and committed; the dated log below records the work as it happened. Checked against the
merged code on 2026-11-29, when only this status table was stale.

## 2026-10-11 — spec written
- Decisions recorded: delivery 2–4 days, short order numbers, two-column mobile product grid, admin without storefront chrome, free packaging stays + Rs. 200 gift wrap, SALE badges/empty stars deferred, "Test Notebooks" is dev-only.
- Design note found while planning order numbers: the current long order number is half of the **guest proof** (email + number) for tracking and payment calls, so a short sequential number needs a separate secret reference and rate limiting — see spec §7.
- Nothing implemented. Waiting for answers to the 4 open questions in the spec, then Phase 1 starts.

## 2026-10-11 — spec updated with the owner's answers
- Order numbers: format **`IBD-AB000`** (two letters + three digits); counter vs random and start value are open questions.
- Phase order changed: short order numbers → gift wrap → **admin (shell + all dashboard improvements) last**.
- Gift-wrap logic and flow to be discussed; clarifying questions listed in spec §11.
- The `(protected)` pages are already out of Google (robots + noindex); they still get proper tab titles. `/track-order` is outside that folder → explicit `noindex` added.

## 2026-10-11 — Phases 1 (part) and 2 implemented — uncommitted, branch `045-ux-fixes-batch-1`
**Titles (Phase 1):** new server `layout.tsx` for `/cart`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/checkout`, `/track-order`; `lib/collections.ts` (collection labels + category display-name lookup); `app/products/page.tsx` `generateMetadata` handles `?collection=` and proper-cases `?category=` (the proxy lower-cases it) — verified over HTTP, e.g. `Office Supplies — Stationery Products | Iqbal Book Depot`, `Featured Products | …`. `robots` meta confirmed (`noindex` on protected pages and track-order, `index` on `/faq`).
**Delivery 2–4 (Phase 1):** `STANDARD_DELIVERY_DAYS` in `lib/business.ts`, used by `/faq`, `/shipping-and-returns` and Terms §6.2 (Terms "last updated" → October 11, 2026). **Dev** shipping method text updated to "Delivery within 2-4 business days"; **production: owner edits it in Admin → Shipping** (the cart/checkout read that text from the database).
**Accessibility (Phase 2):**
- One `<main id="main-content">` in the root layout (8 nested `<main>` → `div`); skip link verified: first Tab → "Skip to main content", Enter → focus on `main#main-content`.
- ~80 form labels linked with `htmlFor`/`id` by a script (69 + 11, plus hand fixes), no duplicate ids anywhere.
- **Found while fixing:** the `/products` filters used click-handler `div`s as checkboxes and as the in-stock switch — unusable by keyboard/screen reader. Replaced with real (visually hidden) inputs: category and rating checkboxes, `role="switch"` for in-stock; verified keyboard-only (Space toggles, count 43 → 31 → 43). Expand/collapse buttons named with `aria-expanded`.
- Names: sort select, grid/list (`aria-pressed`), clear-search, remove-filter chips, password show/hide (32 px, `aria-pressed`, verified toggling), breadcrumb landmarks.
- Headings: sr-only `h2` on `/products` and each account tab; empty cart has an `h1`.
- Tap targets: `@utility tap-link` (32 px) on auth/legal/404/PDP links and breadcrumbs; Copy button.
- `components/WhatsAppFloat.tsx`: 48 px round icon, hidden on `/checkout` and `/admin` (verified), accessible name.
**Re-audit (same script as spec 044, stricter checks, storefront + account pages, 3 widths):** pages without exactly one `<main>` 30 → **0**; heading-order problems 21 → **0**; pages without exactly one `<h1>` 3 → **0**; duplicate ids **0**; horizontal overflow **none**; console errors **none**; small tap targets (< 32 px) 328 → 215 (the rest are product-card internals — Add to Cart 28 px, title link — rebuilt in Phase 3 — and inline text links).
**Deferred:** admin accessibility items (headings, Edit/Delete targets, remaining unnamed controls, tab titles) → Phase 6. Product-page colour/size group labels (open question 10).
**Checks:** `tsc` clean · `vitest` 225 pass / 11 pre-existing failures (baseline) · production build OK (39 pages) · line endings preserved.
**Not done on purpose:** Terms/Privacy layout, price format, manifest icons (rest of Phase 1), two-column mobile grid (Phase 3).

## 2026-10-11 — owner answers recorded in the spec
- Order number: **random but unique** `IBD-AB000` (retry on the rare collision; I/O letters proposed to be left out — to confirm).
- Gift wrap: Rs. 200 **per product line**, **per-product availability switch** in admin (default on), **optional short printed message** (~120 characters), **one standard wrap**.
- Still open: threshold treatment and returns for the wrap fee, mobile "+" add button, admin "View store" link, product-page selector group labels (spec §11).

## 2026-10-11 — all open questions answered; lower-case URLs + two-column grid built (uncommitted)
**Owner answers recorded (spec D7, D11, D12, §6.2, §7, §8.1, §11):** order codes upper-case, letters **I and O never used** (576,000 codes) · the Rs. 200 gift-wrap fee is its **own value on the order** (`giftWrapTotal`), **not** counted toward the Rs. 1,200 free-delivery amount · **refunded if cancelled before wrapping; a wrapped item is not returnable** (to be stated on the product page, cart/checkout, Terms, shipping & returns and FAQ) · mobile cards copy the homepage card (**separate full-width Add to Cart row**, no "+" button) · admin top bar gets a **"View store" link** · customers never see the dashboard; a **new `MODERATOR` role** does (permissions proposed in §8.1, confirmed at Phase 6 start).
**Lower-case category URLs (D11, Phase 1):** the 301 hop and the non-canonical breadcrumb markup came from internal links using mixed-case names. New `categoryPath()` in `lib/collections.ts`, used by sitemap, canonical, Footer, CategoryBar, SearchModal, QuickCategoryRow, ProductDetailClient and the product `BreadcrumbList`. Test: `tests/unit/collections.test.ts` (4 pass).
**Two-column mobile grid (Phase 3.1):** `/products` grid is `grid-cols-2` on phones; `ProductGridCard` uses the homepage card's compact layout below `sm` (square photo, 2-line title, price over a full-width 44 px Add to Cart row) and is unchanged from `sm` up. Verified with Playwright on the dev DB at 320/375/414/768/1440: 2/2/2/2/3 columns, no horizontal overflow, equal card heights per row, no console errors, 0 small tap targets in cards on phones; page ≈ 3,550 px at 375 (was ≈ 5,500). `tsc` clean.
**Next:** rest of Phase 3 (product page, cart, checkout, track-order), rest of Phase 1, then backend work for Phases 4–5 and the admin phase.

## 2026-10-11 — Phase 1 finished, Phase 3 finished (uncommitted)
- **Phase 1:** `formatRs` everywhere (46 + 11 replacements, hand-grouped so no hydration differences); Terms/Privacy restyled to the site container/fonts; manifest `any` + `maskable` icons.
- **Phase 3.2 product page:** one-line breadcrumb, full-width tabs (`tablist`), sticky Add to Cart bar on phones (hides at the end of the content; WhatsApp icon lifts above it), confirmed trust facts (free-delivery amount read from the shipping method), option groups labelled (`role="group"`).
- **Phase 3.3 cart:** aligned columns, wrapped names, spacing above Proceed, consistent prices, honest trust labels.
- **Phase 3.4 checkout:** field order Name → Phone → Email → Street → City → Postal → Province; focus pages (`/checkout`, `/login`, `/register`) lose announcement bar, category bar and footer; 3 click-`div` checkboxes → real inputs; duplicate delivery text removed.
- **Phase 3.5 track-order:** help text + WhatsApp link.
- **Extra fixes:** account order page's invented delivery estimates replaced with the standard 2–4 days; dev DB shipping `duration` → "2-4 business days" (**production owner action: Description and Estimated delivery of Standard Delivery**).
- **Checks:** `tsc` clean · vitest 233 pass / 11 pre-existing failures (baseline; 8 new tests; `CategoryBar` and `VariantSelector` tests updated to the lower-case URL and `Rs. 250` format) · production build OK · Playwright on the dev DB (320/375/414/768/1440).
- **Next:** Phase 4 (short order numbers, backend + frontend), Phase 5 (gift wrap), Phase 6 (admin).

## 2026-10-11 — Phase 4 built: short order numbers `IBD-AB000` (backend spec 046; uncommitted)
- Backend: schema + migration (applied to the **dev DB only**; backfill verified 59/59 distinct), generator/parser util, `createOrder`, tracking (short or long number + email, generic 404), new per-email rate limiter, all order emails + links, `displayNumber` in order/payment/promo/status responses. Docs: `ibd-backend/specs/046-short-order-numbers{,-API,-TEST-CASES}.md`, PRD FR-ORDER-025…027, `DOCUMENTATION.md`.
- Frontend: `humanOrderNumber` used on the checkout success/pending/XPay screens, account orders, admin orders (search by short number) and payment verification, Track Order page.
- Tests: backend new suites pass (32 tests) and `order-placement.db` passes (11, with a format assertion); full backend run shows failures that are **not** from this work — DB-backed suites time out when run in parallel against the remote dev DB, variant tests fail on a missing `sku`, and `xpay-sweeps` refuses to run because the dev DB holds 11 old abandoned orders that are not its own test rows (one of its tests still ran the sweep and restocked 2 units — dev data only). Frontend: tsc clean.

## 2026-10-11 — Phase 5 built: gift wrap + Admin → Features switches; new hero slide (uncommitted)
- **Owner request:** every extra feature gets an on/off switch **stored in the DB**, controlled from the Admin panel → built (spec §7.6, D13; backend spec 047). Gift wrap ships **OFF**.
- **Backend (spec 047):** `store_settings` + feature registry, public `GET /store-settings`, admin `GET/PATCH /admin/features`; gift wrap on cart, drafts, guest/signed-in orders (server-applied fee, one per line, own `giftWrapTotal`, per-line fee snapshot, goods-only promo/free-delivery), `giftWrapAvailable` per product, staff "mark wrapped" endpoint, wrap + escaped message in the order emails. Dev DB migrated. Tests: `gift-wrap.db` (8), `store-settings` (11), email cases; docs 047 (+API, TEST-CASES), PRD FR-ORDER-028…031 / FR-FEATURE-001…003, DOCUMENTATION.md.
- **Frontend:** product page option, cart control + separate row, checkout summary/`expectedTotal`/draft, account/track/admin order views (packer box + Mark as wrapped), per-product switch in admin forms, **Admin → Features** page, policy text in Terms / Shipping & returns / FAQ (spec §7.7).
- **Hero:** new 2nd slide "IBD Quality · Since 1975" — *"Made in our workshop. Sold at our counter."* with the shop-front photo, primary button "Shop the Quality range" (→ `/products?collection=locally-made`), WhatsApp secondary on desktop only. **Old first slide kept** until the owner approves replacing it. Checked at 320/375/768/1440 (phone: no button/dots collision; tablet: copy kept off the photo).
- **Bug found by the browser check:** the Add to Cart memo comparator ignored the new props, so a ticked wrap never reached the cart — fixed.
- **Checks:** backend `tsc` clean; frontend `tsc` clean; vitest — the same pre-existing failures as the baseline (Buttons, user-flows, VariantManagement); new tests pass; production build OK.
- **Dev DB note:** gift wrap is currently switched **ON** in the dev DB (needed to test). Production stays off until switched on in Admin → Features.
- **Next:** Phase 6 (admin shell, dashboard, MODERATOR role).

## 2026-10-12 — Phase 6 built: admin shell, dashboard, MODERATOR role, polish (uncommitted) — all six phases done
- **Backend (spec 048):** `MODERATOR` role (migration applied to the **dev DB only**), `requireStaff` and a route split (staff: dashboard/reports/orders/payment verification/wrap marking; admin only: everything else; refunds admin-only), last-admin guard, new `GET /admin/dashboard/overview` (Karachi days), tolerant address parsing (an old malformed order row had made the whole admin order list answer 500). Docs: spec 048 + API + TEST-CASES, PRD FR-ADMIN-020…022, DOCUMENTATION.md.
- **Frontend:** no storefront chrome in `/admin` (`HideOnAdmin`; deviation from route groups explained in spec §8.5), new shell with **View store ↗**, role-aware navigation and a phone drawer, `/admin` → dashboard, per-page titles, dashboard rebuilt, role-restricted pages via `proxy.ts` + `lib/adminAccess.ts`, Users screen with Moderator, orders (search incl. guests, date range, copy/Maps/WhatsApp/Call), products (view-only for moderators, no-photo flag), accessibility fixes, account page link to the dashboard.
- **Verified in the browser** (dev DB, local backend, a temporary moderator account): admin sees everything; moderator sees 4 pages and is redirected from the rest, sees no Add/Edit/Delete, gets 403 from the API on users/features/refunds; sweep of all admin pages at 375 and 1440 px is clean; the dashboard numbers match the dev DB.
- **Checks:** backend `tsc` clean, new backend tests pass (role matrix 69, role change 5, overview 7, plus the earlier phases'); frontend `tsc` clean, vitest = baseline (Buttons, user-flows, VariantManagement pre-existing; 249 pass), production build OK.
- **Deferred (small, listed in spec §8.5):** printable packing slip, inline status change from the order row, inline stock edit, bulk product actions.
- **Final test file:** `045-ux-fixes-batch-1-TEST-CASES.md`.

## 2026-10-12 — Phase 7 built: homepage "Pay online, safely" section with an env switch (uncommitted)
- New small homepage section: cards and JazzCash through **XPay by PostEX**, "you type your details into XPay's form, not ours", "we never see or store your card details", 3-D Secure "may", cash on delivery / bank transfer always available. Wording matches the FAQ, About and Privacy pages.
- **Switch:** `NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS` (default off, `.env.example` updated, build-time). Off → section absent and no XPay request from the homepage. See spec §8b.
- Checked at 320/375/768/1440 px on and off; `securePayments` unit tests (8) pass.
- Copy fix from review: "Pay by Debit & credit cards" → "Pay by debit or credit card or JazzCash".
- **Owner action:** set the variable to `true` and rebuild when online payment goes live in production.

## 2026-10-12 — Phase 7b built: gift wraps pending in Admin → Orders (uncommitted)
- Owner suggested a gift-wrap area in admin; built as a **filter + amber "N orders have gift wraps pending" banner in `/admin/orders`** (where the *Mark as wrapped* button already is). Dashboard card now links to `/admin/orders?giftWrap=pending`. Backend: `GET /admin/orders?giftWrap=pending` (spec 047 addendum), shared "still to do" rule with the dashboard count.
- **Pre-existing bug fixed:** the orders page only ever showed the latest 10 orders and the status buttons didn't filter on the server. Now loads up to 100 and filters in the browser; wraps pending come from the server.
- Verified in the browser (dev DB, 375 px): dashboard card → filtered view → "Show all orders" (85 listed, was 10) → mark one wrapped → count 3 → 2. Backend DB test added (green). Test rows restored afterwards.
- Gift icon instead of an emoji in the banner (emoji font missing in the test browser).
- **Follow-up (same day): finding wrapped orders.** When nothing is pending the banner disappears, so added a permanent *Gift wrap* filter (any order / To wrap / Wrapped / All gift-wrapped, with counts) and a per-order badge (to wrap / wrapped / not wrapped). Backend `giftWrap=any`. Verified at 375 px: wrapped the last pending orders → banner "All gift wraps are done", filter and "Wrapped (3)" list remain. Unit tests for `wrapProgress` (3).
