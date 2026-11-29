# Spec 043 Implementation Progress — Homepage upgrade

**Spec**: [043-homepage-upgrade.md](./043-homepage-upgrade.md)
**Backend spec**: [ibd-backend/specs/045-homepage-support-apis.md](../../ibd-backend/specs/045-homepage-support-apis.md) (draft, uncommitted)
**Figma**: https://www.figma.com/design/XSO0okIr3wVP2n1SmifgpO
**Branch**: `043-homepage-upgrade` (from `main` @ `5396f68`)
**Started**: 2026-10-10 · **Last updated**: 2026-10-11

## Status

| Phase | State |
|-------|-------|
| 0 — Audit, decisions, concepts | 🟢 Done 2026-10-10 (mobile Figma frames pending — Starter plan tool-call limit) |
| 1 — Quick fixes | 🟢 Done 2026-10-11 (uncommitted on this branch) |
| 2 — Foundations (fonts, palette) | 🟢 Done 2026-10-11 (uncommitted) |
| 3 — Hero | 🟢 Done 2026-10-11 (uncommitted) |
| 4 — Quick category row | 🟢 Done · `components/home/QuickCategoryRow.tsx`, imported by `app/page.tsx` |
| 5 — Server-rendered sections | 🟢 Done · TrustBar, PopularProducts, BulkAndSchoolBand, SecurePayments, HeritageSection, Testimonials and VisitStore are imported by `app/page.tsx`; real 4.6 ★ / 95 reviews are in Testimonials. The backend inquiry endpoint exists (`inquiry.routes.ts`, spec 045) and the form is wired in `/bulk-order`. Only real shop photos remain a content choice — the heritage panel has a finished typographic fallback |
| 6 — Header / footer / announcement | 🟢 Done · `Header`, `Footer` and `AnnouncementBanner` are in the root layout |

Statuses checked against the merged code on 2026-11-29; the log below is historical.

## Log

### Phase 0 — 2026-10-10
- Created branch `043-homepage-upgrade`. **No application code changed.**
- Ran backend locally on the dev DB (`JOBS_ENABLED=false`, Sentry off) and the frontend with `NEXT_PUBLIC_API_URL` overridden at runtime; `.env.local` untouched (it points at the production HF Space).
- Playwright audit: 3 viewports, hero slides, autoplay/reduced-motion, keyboard, link targets → `043-assets/`.
- Font specimen (4 pairings) → owner chose **A: Fraunces + DM Sans**, hero card fonts unchanged.
- Owner decisions D1–D20 recorded in the spec.
- Figma concept file created: desktop homepage, hero slides, components/icons, quote form. Mobile page not built (tool-call limit).
- Backend spec 045 drafted (inquiries endpoint + category image). Written before reading `ibd-backend/CLAUDE.md`; §5b now lists its rules (PRD FR, DOCUMENTATION.md, API docs, Prisma/Neon MCP).

### Update — 2026-10-11
- Owner supplied: Google Maps link, **4.6 ★ / 95 reviews**, 4 review screenshots (`043-assets/map-review-*.png`), `standard` shipping method for the free-delivery amount, **WhatsApp-only attachments**, and the future hero plan (slide 2 → Sale, Bulk + School → merged slide 3).
- Spec updated: D4/D9/D10/D12, new §Testimonials (dark screenshots → navy band, 2 × 2 at natural size, stale "x months ago" lines, verbatim alt text), SLIDES-as-config rule, quote form without upload.
- Backend spec 045: attachment endpoint/column removed from v1.
- **New findings (not yet actioned, need owner decisions):** H-17 — `LocalBusinessSchema` (/about) and `ProductSchema` (every product page) publish `aggregateRating 4.9 / 12,000`, and /about shows "12K+" / "4.9★", vs the real 4.6 / 95; H-18 — Terms §7 and `ProductSchema` say **5-day** damaged-goods returns, owner's policy is **3 days via WhatsApp**.

### Update — 2026-10-11 (later)
- Owner re-captured the review screenshots in the **light theme** (379–390 px wide); `map-review-4.png` is now **Kamran Ahmed** (was Mansoor Baig) and has a clean file name.
- §Testimonials rewritten: cream band instead of navy, heading column + 2 × 2 grid at natural width, new transcriptions for alt text; the "dark screenshots" rule is gone.
- Cloudinary: the `cloudinary` plugin was installed (skills available: transformations, docs); the **asset-management MCP is still not connected** (HTTP 405). Not blocking — the BLC crop in Phase 3 can be a delivery-URL transformation of the existing asset.

### Update — 2026-10-11 (code: H-17 / H-18 fixes — first application changes on this branch, uncommitted)
- **Return window 3 days:** `app/terms-and-conditions/page.tsx` §7.1 + §7.2; `components/structured-data/ProductSchema.tsx` (`merchantReturnDays`, override text). Backend: no return-window text found. Terms *conditions* (damaged/defective only) deliberately unchanged → open question 1.
- **Rating claims:** removed `aggregateRating` (4.9 / 12000) from `LocalBusinessSchema.tsx` and `ProductSchema.tsx`; `/about` stats now 51+ years · 4.6★ Google rating · 95 Google reviews (3-column grid); new `lib/googleReviews.ts` (rating, count, Maps URL).
- Cloudinary URLs for the four review screenshots recorded in §Testimonials (all 200, byte-identical to the local files).
- Decisions D21–D25 added (3-day returns, claims removed, form is a formality, no wholesale/retail wording, mobile Figma skipped).
- **Verification:** `tsc --noEmit` clean. `vitest run`: 224 passed, **11 failed in 3 files that don't import anything changed** — `tests/components/Buttons.test.tsx` (cannot resolve `next/server` from `next-auth`), `tests/integration/user-flows.test.tsx` (imports non-existent `@/components/FilterControls`), `tests/components/admin/VariantManagement.test.tsx` (10 UI-text assertions). Not verified against a clean checkout; causes are independent of this change. **Checked against the local servers (dev DB, jobs off):** `/about` and a product page contain **no** `aggregateRating`; product JSON-LD has `merchantReturnDays: 3` and "within 3 days"; Terms shows "3 days of delivery"; `/about` shows 51+ · 4.6★ · 95 and none of 12K+/4.9★/200+; stats strip renders cleanly at 375 px and 1440 px with no horizontal overflow. Servers stopped afterwards.

### Phase 1 — 2026-10-11 (quick fixes) — implemented, uncommitted
**Files changed (22):** `app/globals.css` (calm accent tokens), `lib/badges.ts` (new), `lib/googleReviews.ts` (new), `components/ProductCarouselCard.tsx`, `ProductGridCard.tsx`, `ProductListCard.tsx`, `app/product/[slug]/ProductDetailClient.tsx`, `components/product-section/ProductCarousel.tsx`, `components/header/CategoryBarScroller.tsx` (new), `components/Header.tsx`, `components/HeroPen.tsx`, `components/footer/FooterLinks.tsx`, `hooks/useProductFilters.ts`, `app/products/ProductsPageClient.tsx`, `app/layout.tsx`, `app/page.tsx`, `app/products/page.tsx`, `app/product/[slug]/page.tsx`, `app/about/page.tsx`, `app/terms-and-conditions/page.tsx`, `components/structured-data/{ProductSchema,LocalBusinessSchema,WebSiteSchema,OrganizationSchema}.tsx`.
- **H-05 text sizes:** carousel card — badges/discount tags 8–10 px → 11 px (12 px md+), review count / old price / out-of-stock → 12 px, price ≥ 14 px; old price and review count `gray-400` → `gray-500` (contrast). **Category label untouched (9 px mobile, owner decision).**
- **H-06:** `/products` grid **and** list cards → first category + `+N`.
- **H-07:** image link is now an overlay `<Link>` (aria-hidden, tab-skipped; the title link serves keyboard users) so Quick View / wishlist are no longer inside an `<a>`; hover actions also open on **keyboard focus**; "View All" is a real `<Link>` styled as the button (client-side navigation, 44 px tall).
- **H-08:** `CategoryBarScroller` — edge fades, desktop (xl+) scroll buttons, swipe chevron on touch until first scroll, reduced-motion aware; re-measures when categories load.
- **H-09:** desktop nav links get `py-2` (underline repositioned).
- **H-11:** Speed Insights rendered in production only (CSP untouched); logo (165×43 / 140×36, the PNG's real aspect), WhatsApp badge and hero pen given matching dimensions + `h-auto`.
- **H-15:** footer category links use the real category names; an unknown `?category=` now shows a notice ("We couldn't find a category called …") instead of silently listing everything.
- **Badges (D3):** SALE clay · HOT amber · NEW sage · LIMITED plum via `lib/badges.ts` (cards + product page); discount tags use clay-dark on clay-soft.
- **H-17/H-18 completed:** Terms §7 rewritten to the owner's policy (D26); `ProductSchema` no longer claims free/mail returns or a "damaged only" override; delivery copy fixed in all metadata/JSON-LD (D27).
- **Verification (local backend on dev DB, jobs off):** `tsc` clean · `vitest` 224 pass / 11 fail — **identical to the pre-change baseline** (same 3 pre-existing files) · Playwright at 375 px and 1440 px: buttons-in-links **59 → 0**; tap targets < 24 px **→ 0**; mobile text < 12 px only the intended 9 px category labels (38) and 11 px badges/discount tags (79), none on desktop; category bar scrolls (last item "Books & Reading" reachable, left button appears, hint hides after scroll); `/products` cards show ≤ 2 category spans (first + `+N`); unknown-category notice shows; all 4 footer links filter correctly; SALE badge `rgb(180,101,74)`; no horizontal overflow; homepage console only has the category-section `fill` warning (disappears with that section in Phase 4).
- **Findings along the way:** (1) **ESLint cannot run in this repo** — `eslint-plugin-react` crashes under ESLint 10 (`getFilename is not a function`) on any file; pre-existing. (2) A stale Next dev cache served CSS without the new colour classes until `.next` was deleted — a dev-only cache issue; a production build was run as the real check (see below). (3) `/products` dev console logs LCP-image warnings for lazy-loaded product images (open question 3).

### Phase 1 addendum — 2026-10-11 (LCP + returns)
- **LCP warnings fixed:** first 4 cards on `/products` grid (3 in list view) load eagerly, the first 2 with `fetchPriority="high"`; product-detail main photo uses `loading="eager"` + `fetchPriority="high"` instead of the deprecated `priority`, and its first thumbnail (same URL) is eager too (Next's dev check matches by URL, so a lazy twin triggered a false warning). Result: **no LCP warnings on `/`, `/products` or `/product/[slug]`** at 375 px and 1440 px.
- **Terms §7 (owner decisions):** §7.3 kept as the non-returnable list and cross-referenced from §7.1; refunds stay 7–10 business days; §7.6 now says the customer pays return shipping for change-of-mind returns **when the order was delivered by a third-party courier**.

### Phase 2 — 2026-10-11 (fonts) — implemented, uncommitted
- **Loading (`app/layout.tsx`):** Fraunces (variable, `opsz` axis) + DM Sans (variable) preloaded; Jacques Francois + Italianno kept for the hero card only, **not preloaded** (they load on demand on the homepage). Jacques Francois Shadow and Jaldi removed.
- **Classes:** `font-body` (DM Sans) · `font-heading` (Fraunces 600, −0.01em) · `font-hero-serif` / `font-hero-script` (hero card only). 69 files / 1,254 + 69 + 13 usages renamed mechanically; 63 heading lines lost `uppercase` and wide tracking (the "IBD" wordmarks keep theirs). `body` now sets DM Sans and the real ink colour (H-12); `h1`/`h2` default to Fraunces; `.btn-primary/.btn-secondary/.view-all-btn` use DM Sans semibold; `.section-title` is sentence-case Fraunces. Hero buttons/eyebrow explicitly keep Jacques Francois.
- **Verification (local backend on dev DB):** 11 pages × 2 widths — fonts in use are exactly **DM Sans, Fraunces, Italianno, Jacques Francois** (the last two only in the hero card: eyebrow + buttons Jacques, headline Italianno); **no horizontal overflow** anywhere; the only text spill is the product-page breadcrumb's intentional ellipsis on mobile; only console warning left on the whole site is the old category section's `fill` warning (Phase 4). `tsc` clean; `vitest` 224 pass / 11 fail (**identical to baseline**); **production build passes** (21 s compile, 36/36 pages, no font warnings); line endings preserved on all 81 changed files.
- **Not visually checked (need a login):** admin screens, checkout, account pages — they use the same classes (verified by build + class audit) but I couldn't open them; worth a quick look by you.
- **Two mistakes caught by the checks:** (1) my rename also rewrote the CSS variable name `--font-jacques` inside `layout.tsx` to `--font-body`, silently dropping the hero's Jacques Francois until the check showed `--font-jacques` empty — fixed; (2) the dev server does not see file changes on `/mnt/c`, so edits need a restart (plus `rm -rf .next` after CSS/font changes) before measuring.

### Phase 3 — 2026-10-11 (hero) — implemented, uncommitted
**New:** `components/hero/slides.ts` (typed slide config + `QUOTE_FORM_ENABLED`), `components/hero/HeroBrandSlide.tsx`, `components/hero/HeroPromoSlide.tsx`, `lib/whatsapp.ts`. **Rewritten:** `components/HeroSection.tsx`. **Edited:** `app/layout.tsx` (skip link + `#main-content`), `components/Header.tsx` (uses `lib/whatsapp.ts`), `app/globals.css` (`ibd-navy-deep`, `ibd-whatsapp` tokens), `app/terms-and-conditions/page.tsx` (§7.6: free return delivery for local Karachi deliveries), `app/about/page.tsx` (first photos eager — LCP).
- **Slides:** (1) brand — hero card and its fonts unchanged, nested animation stack removed; (2) **Bulk orders** — BLC pack via Cloudinary `c_crop,x_460,y_25,w_740,h_615` (just the pack; the banner's baked-in text/button/feature strip are gone), WhatsApp CTA with the generic bulk message; (3) **School lists** — placeholder panel, WhatsApp CTA with the school-list message. The "Request a quote" button is built but hidden (`QUOTE_FORM_ENABLED = false`).
- **Layout:** desktop 480 → **560 px (lg) / 600 px (xl)**; phones/tablets stay 480 px (photo on top, copy below; md+: photo right half fading into the navy copy panel).
- **Animation:** overlapping opacity cross-fade (700 ms) — at 350 ms mid-transition the two slides' opacities sum to 1.0, so no blank gap (was `AnimatePresence mode="wait"`); one calm rise-and-fade entrance per slide; all transitions off under `prefers-reduced-motion`.
- **Accessibility (H-10):** one persistent page `<h1>` (visually hidden; slide headings are `<h2>`); `role`/`aria-roledescription` carousel + labelled slides; inactive slides `inert` + `aria-hidden`; live region `off` while autoplaying, `polite` when stopped; dots have `aria-current`; **pause/play button**; autoplay (6 s) is **off for reduced-motion** (no button then), pauses on hover, on **keyboard** focus, when the hero is off-screen, and for good after a touch swipe or the pause button; pressing **Play** overrides the focus pause (a mouse click's focus no longer freezes it — bug found by the test and fixed); swipe on touch; skip-to-content link on every page.
- **Verified (local backend on dev DB):** desktop 1440 → hero 600 px, exactly one `<h1>` at all times, correct `aria-hidden`/`inert` per slide, zero console output; WhatsApp links open in a new tab (`noopener noreferrer`) with the exact generic messages (decoded and compared); BLC image loads (710 × 590); autoplay advances by itself, stops on pause button / hover / keyboard focus, resumes on Play; reduced-motion → no autoplay, no pause button; mobile 375 / 320 / tablet 768 → no horizontal overflow, headings and CTAs inside the hero on both promo slides (320 px: bulk title wraps to 4 lines, still fits); swipe left/right works and stops autoplay for good; skip link is first on Tab, visible, and moves focus to `#main-content`; 11 pages × 2 widths → no overflow, `#main-content` everywhere, fonts still the four expected, only console output is the old category section's `fill` warning (Phase 4). Final: `tsc` clean, `vitest` 224 / 11 (baseline), **production build passes (36/36)**, line endings preserved on all 81 changed files.
- **Notes:** `/cart` renders no `<h1>` when empty (pre-existing, outside this spec). The first hero screenshot after wiping the dev cache lacked the photo (cold image optimiser); warm loads are fine.

### Phase 4 — 2026-10-11 (quick category row) — implemented, uncommitted
**New:** `components/home/QuickCategoryRow.tsx`. **Removed:** `components/CategorySection.tsx`. **Edited:** `types/api.ts` (`Category.imageUrl`), `app/actions/products.ts` (`getCategoryTreeView(revalidate?)`).
- Server-rendered row under the hero: top-level categories in `displayOrder`, at most 9 + "All products"; icon picked by category name (lucide) or the category's photo once one is set; `id="categories"` (hero "Browse Categories" now lands here); scrolls horizontally below `xl` with an edge fade, spreads evenly at `xl`.
- The old bottom "Browse by Category" section is gone (its `fill` console warning with it).
- **Found by the check:** the spread layout overflowed at 768 px → spread moved to `xl`.

### Phase 5 — 2026-10-11 (homepage sections, quote form, backend) — implemented, uncommitted
**New (`components/home/`):** `TrustBar`, `PopularProducts` (client tabs), `BulkAndSchoolBand`, `HeritageSection`, `Testimonials`, `VisitStore`; `lib/shipping.ts`, `lib/business.ts`, `app/actions/inquiries.ts`, `app/bulk-order/{page,BulkOrderForm}.tsx`. **Rewritten:** `app/page.tsx` (async server component, `revalidate = 300`, one `Promise.all`). **Removed:** `ProductSection.tsx`, `product-section/ProductCarousel.tsx`. **Edited:** `lib/features.ts` (+`quoteForm` flag; I first overwrote this existing file by mistake and restored it from git), `hooks/useProductFilters.ts` + `ProductsPageClient.tsx` (`?collection=featured|new-arrivals|locally-made`), `ProductCarouselCard.tsx` (`fluid` + container-query price row), `app/actions/shippingMethods.ts`, `app/sitemap.ts`, `.env.example`.
- **Order:** Hero → quick categories → trust bar → Popular right now (tabs) → bulk & school lists → heritage → testimonials → visit the store. No Deals section yet (D30).
- **Server-rendered (H-14):** product names, trust bar and review images are in the raw HTML; a list the backend fails to deliver is retried in the browser, so the page is never empty.
- **Trust bar** reads the free-delivery amount from the `standard` shipping method (Rs. 1,200 today) and links returns to Terms §7.
- **Quote form** (flag off by default, D31): 422 field messages from the server appear under each input; empty submit focuses the first bad field; honeypot field; WhatsApp button always beside the submit button; success screen offers WhatsApp for a faster reply. Verified end to end against the local backend: empty submit (3 field errors, focus on name), real submit → row stored with phone `923332359864`, honeypot → fake success and **no row**, flag off → `/bulk-order` 404 and not in the sitemap, flag on → "Request a quote" links appear (hero + band) and the page is in the sitemap. Test rows deleted.
- **Backend 045** (separate repo, branch `045-homepage-support-apis`): `POST /inquiries`, `Category.imageUrl`, a fix for a product-list cache-key bug that made `/products` show 4 items — see the backend spec. 48 backend tests pass; migration applied to the **dev database only**.
- **Cards:** equal heights per row at 1440 / 768 / 375; narrow cards stack the price above a full-width 44 px button (container query) instead of squeezing.

### Phase 6 — 2026-10-11 (announcement, header, footer, help pages) — implemented, uncommitted
**Rewritten:** `components/AnnouncementBanner.tsx`, `components/Footer.tsx`. **Removed:** `components/footer/FooterLinks.tsx`, `FooterContact.tsx`. **Edited:** `components/Header.tsx`, `components/header/MobileMenu.tsx`. **New:** `app/shipping-and-returns/page.tsx`, `app/faq/page.tsx`, `components/info/InfoPage.tsx`; `app/sitemap.ts`. **Admin:** `app/admin/categories/page.tsx`, `components/admin/CategoryTreeWithInlineEdit.tsx`, `app/actions/categories.ts` (category photo, D33).
- **Announcement bar:** static server markup (no animation), "Delivering in Karachi · Free delivery over Rs. 1,200 · More cities coming soon"; the amount comes from the `standard` shipping method (5-minute cache) and the clause disappears if none offers free delivery.
- **Header:** visible search field at lg+ (icon on tablets), wishlist icon + count, "Track order" / "My orders", categories in admin order, mobile hamburger/search/cart 44 px (were 24–32 px), narrower logo at ≤ 359 px so nothing overlaps at 320 px.
- **Footer:** static, navy-deep; Shop / Help / Company / Visit-or-call columns, hours, social + WhatsApp, "We accept" pills. The scroll animations are gone (they left the contact column faded in full-page screenshots).
- **Pages:** `/shipping-and-returns` and `/faq` use only facts from Terms §5–7 and the live threshold; FAQ is accessible `<details>` with `FAQPage` JSON-LD.
- **Verification (production build against the local backend on the dev DB):** `tsc` clean · `vitest` **224 pass / 11 fail — identical to baseline** · `npm run build` passes · Playwright 5 widths (1440/1024/768/375/320) × 5 pages (`/`, `/faq`, `/shipping-and-returns`, `/about`, `/products`): no horizontal overflow, one `<h1>` each, **no header/footer tap targets under 32 px**, desktop nav fits at 768; homepage section order identical at desktop/tablet/mobile; popular-tab switching + arrow keys; collection pages show the right titles (unknown → "All Products"). The only console message is `/_vercel/speed-insights/script.js` 404 — expected when a production build runs outside Vercel.
- **LCP/CLS on the production build (H-16, local, throttled 4× CPU + slow 4G):** `/` LCP 1.2 s, CLS 0.056; `/products` LCP 1.0 s, CLS 0.067; desktop LCP 0.15 s / 0.12 s, CLS 0.043 / 0.039 (was 4.9 s in dev). Re-measure on the deployed site.
- **Not checked:** admin, checkout and account pages visually (login needed); the real owner email (Brevo) from an inquiry; production database migration.

### Follow-up — 2026-10-11 (hydration + admin-only inactive products)
- **Hydration error on `/` fixed** (`components/HeroSection.tsx`): `useReducedMotion()` returns the visitor's real setting on the client's first render but `null` on the server, so for anyone who prefers reduced motion the carousel's `aria-live` ("off" vs "polite") and the pause button differed between server and client. The setting is now applied after hydration. Reproduced first (reduced-motion browser: 1 hydration error with the old code), then verified 0 errors with the fix in both reduced and normal motion; behaviour unchanged (reduced motion → no autoplay, no pause button).
- **Admin products page keeps working after the backend change:** `getProducts` (`app/actions/products.ts`) sends the admin's token only when `includeInactive` is requested; the public storefront remains anonymous. (The backend now ignores `includeInactive` for non-admins — see backend spec 045 §7.1.) Verified at API level; the admin page itself was not opened (needs a login).

### Follow-up 2 — 2026-10-11 (all inactive records admin-only)
- Backend now hides every inactive product, variant and category from non-admins (404). Frontend: `getProductById`, `getProductVariants` and `getVariantImages` accept `{ admin: true }` (sends the session token); the admin product edit page and `VariantManagement` use it. Storefront calls stay anonymous. Checkout and "order again" already treat a missing product as unavailable. Not clicked through in a browser (admin login needed).
- Side effect: inactive **variants** no longer appear in the storefront variant picker (the backend used to return them).
- Backend validation middleware now applies the cleaned body (order phones stored as `+92…`) — see backend spec 045 §8.
- Verified: `tsc` clean, `vitest` 224 pass / 11 fail (baseline), production build passes (39 pages). Pushed as branch `043-homepage-upgrade` (commit `84d2bb4`), not merged.

### Follow-up 3 — 2026-10-11 (embedded map)
- **`components/home/VisitStore.tsx`:** the Google Maps embed fills the right column on desktop (same height as the details card) and sits under it on phones/tablets (min height 320 px); `title`, `loading="lazy"`, `referrerPolicy="strict-origin-when-cross-origin"`, full-screen allowed. The earlier decorative panel is gone; the "Open in Google Maps" button stays.
- **`lib/csp.ts`:** `frame-src` now includes `https://www.google.com/maps/` (path-scoped, `frame-src` only). **`lib/business.ts`:** `STORE.mapEmbedUrl`. New test in `tests/unit/xpay-csp.test.ts` (21 tests pass): the origin is path-scoped, never the bare host or a wildcard, and absent from `script-src`/`connect-src`/`default-src`/`object-src`.
- **Verified in a browser with the CSP set to enforcing (`CSP_ENFORCE=true`):** at 1440 / 1024 the map is right of the card at the same height; at 768 / 375 it stacks below; the frame navigates to `google.com/maps/embed` and renders the pin and the 4.6 ★ (95) card; no CSP errors; no horizontal overflow.
- **Heads-up:** `lib/googleReviews.ts` has an uncommitted change that was **not** made by me — the Maps link was switched to `https://maps.app.goo.gl/f5ibeZweY364WUkm8`. Left as is.
- **Production:** the CSP is report-only unless `CSP_ENFORCE=true` is set there; either way the map works. The change ships with the next deploy of this branch.

## Open items
See spec §Open questions.
