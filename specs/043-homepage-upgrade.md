# 043 — Homepage upgrade (frontend)

**Status:** ✅ **Implemented 2026-10-11 (Phases 1–6), uncommitted** — remaining owner items: school-lists slide photo, turning the quote form on (needs backend 045 deployed), category photos · **Updated:** 2026-10-11
**Branch:** `043-homepage-upgrade` · **Progress:** [043-Progress.md](./043-Progress.md)
**Evidence:** [043-assets/](./043-assets/) — Playwright screenshots + JSON reports, font specimen, Figma renders
**Figma concepts:** https://www.figma.com/design/XSO0okIr3wVP2n1SmifgpO (desktop homepage, components, hero slides, quote form — **mobile page still empty**, see §Figma)
**Backend dependency:** [ibd-backend/specs/045-homepage-support-apis.md](../../ibd-backend/specs/045-homepage-support-apis.md) (bulk/school-list inquiry endpoint, category image field)
**Store facts (owner, 2026-10-11):** Google Maps listing `https://share.google/OL4GavrL9M03aWRV7` · **4.6 ★ from 95 Google reviews** · free-delivery threshold = the **`standard`** shipping method · school-list/bulk **attachments: WhatsApp only** (not in v1)

## Goal
Make the homepage feel like a modern, trustworthy stationery shop that keeps IBD's identity (logo, navy palette, 1975 heritage),
fix the defects found in the Playwright audit, and work on every device. Design and layout only — expiring-discount logic and
verified reviews are separate work and are **not** part of this spec.

## Decisions (owner, 2026-10-10)

| # | Decision |
|---|----------|
| D1 | **Identity stays** (logo, navy). The logo PNG has a white background — fine on white surfaces; avoid placing it on coloured bands. |
| D2 | **Fonts: pairing A** — Fraunces (headings) + DM Sans (body/UI). **The hero card keeps its current fonts** (Italianno script headline, Jacques Francois eyebrow/buttons). Drop Jacques Francois Shadow from section headings. |
| D3 | **Palette:** eye-pleasing only, no saturated colours. Keep navy `#2d3473`, ink `#1a1a2e`, cream `#f9f8f5`; calm accents: clay `#b4654a` (sale), sage `#4f7a62` (new), plum (limited). Badges softened. |
| D4 | **Hero = 3 slides:** (1) brand slide, (2) **Bulk orders** (BLC A4 paper as background; CTAs = WhatsApp + quote form), (3) **School lists** (WhatsApp + list form). **No sale slide** until the expiry-discount logic exists; a "Made in Pakistan" slide is dropped. Remove the old "Bulk Orders" slide 4 and the second duplicate-image slide. **Roadmap (owner, 2026-10-11):** once expiring discounts ship, slide 2 becomes **Sale offers** and Bulk + School lists **merge into slide 3** — so build the slides as a config array (`enabled`, order, copy, CTAs) and keep the bulk/school WhatsApp + form components reusable. |
| D5 | WhatsApp CTA text is **generic, never product-specific** (customers may want any product in bulk) — see §WhatsApp messages. |
| D6 | Desktop hero is taller (**≈ 560 px at `lg`, ≈ 600 px at `xl`**; mobile unchanged). Fix the slide animations (§Hero). |
| D7 | **Remove the bottom "Browse by Category" section.** Add a **quick category row** (small square tiles) directly under the hero. |
| D8 | **Section order:** … → Heritage story → Testimonials → Visit the store → Footer (heritage near the bottom, modern layout). |
| D9 | **Testimonials = the 4 supplied Google Maps review screenshots** (`043-assets/map-review-1…4`, light theme, white background) + a link to the Google Maps listing, headline **4.6 ★ · 95 Google reviews**. **No Places API** (cost). Design notes in §Testimonials. |
| D10 | Free delivery threshold is **dynamic** (Rs. 1,200 today, will rise): read it from the **`standard`** shipping method's `freeShippingThreshold` (`getShippingMethods()`, public) — never hard-code; hide the clause if it is null/inactive. Delivery is **Karachi-only for some months**, then nationwide after a courier deal. |
| D11 | Trust claims confirmed true: cash on delivery, 3-day returns (after confirming the order via WhatsApp), COD/bank transfer/online payment, since 1975. |
| D12 | Bulk and school-list ordering is real, with **two entry points: WhatsApp and a form** → backend endpoint approved (backend spec 045). **Attachments are WhatsApp-only in v1** ("Pakistani customers prefer WhatsApp"): the form has **no file upload**; school lists are sent as a photo/PDF in the WhatsApp chat. *(Interpreted from the owner's answer — if "WhatsApp only" was meant to drop the form too, defer backend 045 Part A and Phase 5's form.)* |
| D13 | Real shop photos arrive **2026-10-11**; **placeholders until then**. |
| D14 | Product sections: drop the separate Featured / New Arrivals / Locally Manufactured carousels → **one "Popular right now" section with tabs** (Featured · New arrivals · Locally made), server-rendered. |
| D15 | Product cards: mobile **category label stays 9 px** (owner decision); all other text raised. `/products` grid **and** list card show **first category + `+N`**, like the homepage card. |
| D16 | Approved: announcement-bar, header, footer and badge suggestions; **console-noise changes (a)–(c)**; invalid-markup fix; tap targets; category-bar scroll buttons (desktop) + scroll hint (mobile/tablet); fix H-10 fully. |
| D17 | WhatsApp/newsletter sign-up, Instagram feed — **suggestions only, not implemented.** |
| D18 | "Test Notebooks" category exists only in the dev DB (test data) — not a defect. |
| D19 | Hero-card clipping on narrow phones (H-01) accepted as-is by the owner. The mobile concept still shows the card fitting the screen; adopt only if cheap. |
| D20 | Dev work uses the **local backend on the dev DB**; the Hugging Face Space is production. |
| D21 | **Return window is 3 days everywhere** (owner, 2026-10-11). ✅ Done in code: Terms §7.1/§7.2 and `ProductSchema` (`merchantReturnDays`, override text). Only the number changed — see open question 1 for the conditions. |
| D22 | **Unverified rating/customer claims removed** (owner approved). ✅ Done: `aggregateRating 4.9 / 12000` removed from `LocalBusinessSchema` and `ProductSchema`; `/about` stats now show only what is provable — 51+ years, **4.6★ Google rating, 95 Google reviews** (from `lib/googleReviews.ts`); "12K+ customers" and "200+ products" dropped. |
| D23 | **The quote form is a formality; WhatsApp is the primary path** — most customers will use WhatsApp. WhatsApp is the prominent button everywhere; the form is the quieter secondary action (outlined/light), keep it short, and give it low build priority within Phase 5. |
| D24 | **Our copy never says "wholesale" or "retail".** Use "bulk orders" / "school lists". (Existing: `HeroSection.tsx:41` "…wholesale purchases" goes away with slide 4 in Phase 3. The Figma slide-2 eyebrow "Bulk & wholesale" → "Bulk orders". Reviewers' own words in the screenshots stay untouched.) |
| D26 | **Returns policy (owner, 2026-10-11):** any product within 3 days of delivery if unused, undamaged and in its original packaging; not if the customer intentionally damaged or altered it. **Not returnable (§7.3, confirmed by the owner):** customized/personalized items, broken seals, used or damaged items (not our fault), sale/clearance items (unless defective). **Refunds 7–10 business days** (unchanged). **Return delivery fee:** none when we delivered the order ourselves locally in Karachi; for change-of-mind returns the customer pays **when the order was delivered by a third-party courier**; for damaged/defective items we arrange pickup or cover it. ✅ Terms §7.1/§7.2/§7.3/§7.4/§7.6 updated; §7.1 now points to §7.3. |
| D27 | **Delivery copy:** "Delivering across Karachi, with nationwide delivery coming soon" replaces "fast nationwide delivery" and "12K+ customers" in all page metadata and JSON-LD (home, layout, products, product, WebSite, Organization). ✅ Done in Phase 1. |
| D25 | **Mobile Figma frames will not be built** (Starter plan limit resets in about a month) — mobile is built from the spec's responsive rules. |
| D28 | **Fonts are site-wide Fraunces (headings) + DM Sans (everything else); the hero card keeps Jacques Francois + Italianno** (owner, 2026-10-11). ✅ Done in Phase 2: classes renamed `font-jaldi`→`font-body`, `font-jacquesShadow`→`font-heading`, `font-jacques`→`font-body`, hero-only `font-hero-serif` / `font-hero-script`; headings are sentence case (all-caps and wide tracking removed from 63 heading lines; the "IBD" wordmark keeps its spacing); `h1`/`h2` default to Fraunces; body font + colour fixed (H-12). |
| D29 | **Hero rework (Phase 3) implemented 2026-10-11:** 3 slides from a typed config (`components/hero/slides.ts`); desktop height 480 → 560 (lg) / 600 (xl); overlapping cross-fade; one calm entrance; WhatsApp-primary CTAs with the generic pre-filled messages (`lib/whatsapp.ts`); BLC pack cropped from the existing Cloudinary banner by URL transformation; school-lists slide uses a calm placeholder panel until a photo is supplied; quote button hidden behind `QUOTE_FORM_ENABLED` until Phase 5 + backend 045; full carousel accessibility (see Progress). |
| D30 | **Phase 4–5 (2026-10-11):** quick category row = top-level categories by `displayOrder` (max 9 + "All products"), lucide icon chosen by name or the category's `imageUrl`; page is server-rendered with 5-minute ISR; "Popular right now" tabs (Featured / New arrivals / Locally made) with "View all" → `/products?collection=…`; trust bar facts (COD, 3-day returns, free delivery over the live `standard` threshold, since 1975); bulk & school-list band (WhatsApp first); heritage panel; 4 Google review screenshots; visit-store card. The "Deals" section is intentionally absent until expiry discounts exist. |
| D31 | **Quote form (`/bulk-order`)** exists but is **off by default**: `NEXT_PUBLIC_ENABLE_QUOTE_FORM` (feature-flag registry `lib/features.ts`). Off → the page 404s, no "Request a quote" buttons, not in the sitemap. Turn on only after backend 045 is deployed. WhatsApp stays the primary route; the form has no file upload and a hidden honeypot. |
| D32 | **Phase 6 (2026-10-11):** announcement bar (server, calm navy-deep, free-delivery amount from the `standard` shipping method); header gets a visible search field (lg+), wishlist icon with count, "Track order" (guest) / "My orders" (signed in → `/user/orders`), category bar in admin `displayOrder`, 44 px tap targets; footer is static server markup in navy-deep with Shop / Help / Company / Visit columns, hours, WhatsApp and accepted payments; new `/shipping-and-returns` and `/faq` pages (facts only, wording matches Terms §5–7, FAQ has `FAQPage` JSON-LD). No "wholesale/retail" wording anywhere. |
| D33 | **Admin category photos:** the create form has a Photo URL field and each row has a photo button (modal with preview; empty = remove). Cloudinary URLs only (the backend enforces the host). |
| D34 | **Embedded map (2026-10-11):** the "Visit the store" section now embeds the Google Maps location in the right column (below the details on phones/tablets), replacing the decorative panel. Needs one CSP change: `frame-src` gains `https://www.google.com/maps/` — scoped to the `/maps/` path, `frame-src` only, nothing added to `script-src`/`connect-src` (`GOOGLE_MAPS_EMBED_ORIGIN` in `lib/csp.ts`, pinned by a test). The embed URL lives in `lib/business.ts` (`STORE.mapEmbedUrl`); the "Open in Google Maps" button stays for directions. Supersedes the earlier "no embedded map" choice. |

## Audit findings (Playwright, mobile 375 / tablet 768 / desktop 1440)

| ID | Finding | Evidence | Resolution |
|----|---------|----------|------------|
| H-01 | Hero text card fixed at 426 px; clipped 127/72/33 px at 320/375/414 px | `report-interactive.json` → `heroCardByWidth` | Accepted (D19) |
| H-02 | Slide 2 is a BLC product ad with baked-in text and button; empty `alt` | `hero-desktop-slide2.png` | Becomes Bulk slide (D4); crop/re-upload a clean image or split layout — ✅ **Done in Phase 3 (2026-10-11)** |
| H-03 | Slide 4 reuses slide 1's photo; slide 3 link `?category=new-arrivals` shows all products | `linkTargets` | Slides replaced (D4) — ✅ **Done in Phase 3 (2026-10-11)** |
| H-04 | Category section: 6 tiles, one image; first 6 of 50 categories incl. subcategories | `desktop-1440-02-full.png` | Removed; quick row (D7) — ✅ **Done in Phase 4 (2026-10-11)** |
| H-05 | 145 text nodes at 9 px, 28 at 8 px on mobile (spec 024 raised them to 12 px) | `textUnder12px` | Fix, except category label (D15) — ✅ **Done in Phase 1 (2026-10-11)** |
| H-06 | `/products` grid & list cards show 2 categories | `ProductGridCard.tsx:129`, `ProductListCard.tsx:98` | First + `+N` (D15) — ✅ **Done in Phase 1 (2026-10-11)** |
| H-07 | 59 `<button>` inside `<a>` | `buttonInsideAnchor` | Fix — ✅ **Done in Phase 1 (2026-10-11)** |
| H-08 | Category bar clips last item, no affordance | `desktop-1440-01-above-fold.png` | Desktop scroll buttons; mobile/tablet fade + hint — ✅ **Done in Phase 1 (2026-10-11)** |
| H-09 | Header text links 20 px tall; "View All" 19 px | `targetsUnder24px` | Fix (≥ 24 px, 44 px on touch) — ✅ **Done in Phase 1 (2026-10-11)** |
| H-10 | Only slide 1 has `<h1>`; autoplay ignores reduced-motion and touch; no pause; no skip link | `autoplay-*`, `skipLink` | Fix fully (§Hero) — ✅ **Done in Phase 3 (2026-10-11)** |
| H-11 | Console: CSP blocks Vercel Speed Insights *debug* script (dev); `next/image` size warnings | `console` | Approved: (a) render `<SpeedInsights/>` only in production — **no CSP change**; (b) add `height:auto`/`w-auto` to logo, hero pen and WhatsApp images; (c) category `fill` warning disappears with the old section — ✅ **Done in Phase 1 (2026-10-11)** |
| H-12 | `body` font/colour unset (`var(--ibd-dark)` undefined) | `bodyColor`, `fonts` | Foundations phase — ✅ **Done in Phase 2 (2026-10-11)** |
| H-13 | Announcement says "Free standard delivery" unconditionally; metadata says "nationwide" | `AnnouncementBanner.tsx:46`, `app/page.tsx:15` | Threshold-aware, Karachi-only copy (D10) — ✅ **Done** — metadata/JSON-LD in Phase 1; the announcement bar in Phase 6 now reads the free-delivery amount from the `standard` shipping method (clause hidden if none) |
| H-14 | Cards load client-side after hydration (2–5 s in dev) | `msToFirstProductCard` | Server-render (approved) — ✅ **Done in Phase 5 (2026-10-11)**: `app/page.tsx` loads everything on the server with 5-minute ISR; product names are in the raw HTML; lists the backend failed to deliver are retried in the browser |
| H-15 | Footer category links don't match real names; unknown `?category=` silently lists everything | header screenshot, `linkTargets` | Fix links; show "category not found" notice — ✅ **Done in Phase 1 (2026-10-11)** |
| H-16 | Dev-mode LCP 4.9 s (mobile), CLS 0.07–0.10 | `report-viewports.json` | ✅ **Re-measured 2026-10-11** on a production build (local, throttled): mobile 375 LCP **1.2 s** / CLS 0.056 (`/products` 1.0 s / 0.067), desktop LCP 0.15 s / CLS 0.043 — measure again on the deployed site |
| H-17 | **Fabricated ratings in structured data & copy:** `LocalBusinessSchema.tsx:42` (served on `/about`) and `ProductSchema.tsx:80` (**every product page**) publish `aggregateRating 4.9 / reviewCount 12000`; `/about` shows "12K+ happy customers" and "4.9★" (`app/about/page.tsx:87,89`). Real data: **4.6 / 95 Google reviews**, and no product has reviews. Misleading rating markup risks a Google manual action. | grep, §below | ✅ **Done 2026-10-11 (D22).** Remaining: homepage/layout metadata still says "12K+ happy customers" (`app/page.tsx:15`). Originally proposed: remove `aggregateRating` from both schemas (self-serving LocalBusiness ratings aren't rich-result eligible anyway; add per-product markup only when real verified reviews exist); About shows **4.6 ★ · 95 Google reviews** or nothing; drop "12K+" unless provable |
| H-18 | **Returns policy mismatch:** Terms §7 (`terms-and-conditions/page.tsx:238`) and `ProductSchema` say returns within **5 days** for damaged/defective items; the owner's policy is **3 days after confirming the order on WhatsApp**. The homepage trust bar must match the legal text. | Terms page | ✅ Window set to **3 days** in Terms §7.1/§7.2 and `ProductSchema` (D21). Remaining: Terms still limit returns to **damaged/defective** items, and §7.4 says contact by phone/email — see open question 1 |

## Page structure

| # | Section | Notes |
|---|---------|-------|
| 0 | Announcement bar | "Delivering across Karachi · Free delivery on orders over Rs. {threshold} · More cities coming soon"; calm colours; clause hidden if no threshold |
| 1 | Header + category bar | Desktop search field, wishlist icon, "Orders" → **Track order** (guest) / **My orders** (signed in); category bar ordered by `displayOrder`, desktop scroll buttons + edge fade, mobile/tablet fade + hint |
| 2 | Hero carousel — 3 slides | §Hero |
| 3 | Quick category row | §Quick category row |
| 4 | Trust bar | COD · returns (**wording pending H-18**) · free delivery over Rs. {threshold} (`standard` method) · since 1975 |
| 5 | Popular right now | Tabs Featured / New arrivals / Locally made; 8 server-rendered cards; equal-height cards; "View all" per tab |
| 6 | Bulk & school lists | Two options: WhatsApp us · Request a quote |
| 7 | Deals | **Hidden behind a flag** until expiry-discount logic ships |
| 8 | Heritage story | "Since 1975"; shop photo placeholder until 2026-10-11 |
| 9 | Testimonials | Cream band; heading column + 2 × 2 grid of the 4 Google Maps review screenshots at natural width; **4.6 ★ · 95 Google reviews**; "See all reviews on Google Maps" → store link (§Testimonials) |
| 10 | Visit the store | Address, hours, phone, "Open in Google Maps" → `https://share.google/OL4GavrL9M03aWRV7` + static map |
| 11 | Footer | Shop · Help (Shipping & returns, FAQ, Track order, Contact) · Company; payment-method row; fix category links |

### Hero
- **Slides are data, not JSX:** a typed `SLIDES` config (`id`, `enabled`, `kind`, copy, CTAs, image) so the D4 roadmap (slide 2 → Sale, Bulk + School → merged slide 3) is a config change, not a rewrite.
- **Slide 1 — Brand:** current hero card, fonts unchanged (D2), taller on desktop.
- **Slide 2 — Bulk orders:** BLC A4 pack as background. The source banner has text on its left half → crop to the pack (Cloudinary transform) or use a split layout. CTAs: **Chat on WhatsApp** + **Request a quote**.
- **Slide 3 — School lists:** school-supplies photo (placeholder until shop photos); CTAs: **Chat on WhatsApp** + **Send school list**.
- **Animation fix:** replace `AnimatePresence mode="wait"` (blank gap between slides) with an overlapping cross-fade; drop the stacked spring/stagger on every element — one calm entrance; keep swipe on touch.
- **Accessibility (H-10):** persistent visually-hidden page `<h1>` (slides use `<h2>`); `role="region"` + `aria-roledescription="carousel"`, per-slide `aria-label="n of 3"`; visible **pause/play** button; autoplay **off** under `prefers-reduced-motion`, paused on focus-within, hover and after any touch/drag; skip-to-content link (in `layout.tsx`, affects every page); meaningful `alt` on every slide image.

### WhatsApp messages (generic, URL-encoded into `https://wa.me/<NEXT_PUBLIC_WHATSAPP_NUMBER>?text=…`)
- **Bulk:** `Assalam o Alaikum! I'd like a quote for a bulk order.` / `Items:` / `Quantity:` / `Delivery area:` (blank lines for the customer to fill).
- **School list:** `Assalam o Alaikum! I'd like to order a school supply list.` / `School & class:` / `(I'll send the list here)`.
- Never name a product (D5).

### Quote form (`/bulk-order`, or a modal from the hero/band)
Fields: type toggle (Bulk order / School list), name, WhatsApp/phone, email (optional), what do you need, approx. quantity, delivery area, Turnstile, honeypot. **No file upload** (D12) — the form tells school-list customers "send the list photo or PDF on WhatsApp" with the WhatsApp button beside Submit. Submits through a **Server Action** to `POST /inquiries` (backend spec 045). Success state tells the customer we reply on WhatsApp or email.

### Testimonials
Source: the four 5★ Google Maps screenshots in `043-assets/` — **re-captured in Google's light theme on 2026-10-11 so they match the site** (379–390 px wide, 149–245 px tall; `map-review-4.png` is now a *different review* than the first capture). Headline **4.6 ★ · 95 Google reviews** with a button **See all reviews on Google Maps** → `https://share.google/OL4GavrL9M03aWRV7`. Keep the rating/count/URL in one config constant (`GOOGLE_REVIEWS = { rating: 4.6, count: 95, url }`) with a "update when it changes" comment — and **do not** put it in structured data (H-17).

| File | Size | Reviewer | Verbatim text (use as the image `alt`, prefixed "5-star Google review by …") |
|------|------|----------|------|
| `map-review-1.png` | 390 × 155 | Khizar Jan | "you get every stationery items in one shop with wholesale rate" |
| `map-review-2.png` | 380 × 149 | Bahauelddin Sarwar | "The best wholesale shop for books and stationery items in Landhi." |
| `map-review-3.png` | 382 × 245 | khizar abbasi | "Iqbal Book Depot is very Good Hole sale Shop and All counter staff is well mannered, discipline and Honest. Also Owner of this shop very nice person. They also sale School,College,and university's books very economical prices . I have very good experience to buy stationers from here." |
| `map-review-4.png` | 379 × 225 | Kamran Ahmed | "They are having all types of stationery ,copies, books for school,college and offices . This book shop is working since 90s and covered all LANDHI and korangi areas big stationery suppliers with quality good and trained staff help the people for buy with reasonable cost." |

**Hosted on Cloudinary** (cloud `dcfbribvg`, uploaded by the owner 2026-10-11; all four return `200 image/png` and match the local files byte-for-byte — allowed by `next.config.ts` `remotePatterns` and the CSP `img-src https:`):

| File | Delivery URL |
|------|-------------|
| `map-review-1.png` | `https://res.cloudinary.com/dcfbribvg/image/upload/v1791595904/map-review-1_vtfujc.png` |
| `map-review-2.png` | `https://res.cloudinary.com/dcfbribvg/image/upload/v1791595904/map-review-2_yprybq.png` |
| `map-review-3.png` | `https://res.cloudinary.com/dcfbribvg/image/upload/v1791595904/map-review-3_o0sqn1.png` |
| `map-review-4.png` | `https://res.cloudinary.com/dcfbribvg/image/upload/v1791595905/map-review-4_mz4zv1.png` |

Use these URLs (no copy into `public/`); add `f_auto,q_auto` in the delivery URL and keep explicit `width`/`height` on `next/image`.

Layout (desktop ≥ 1024 px): a two-part row inside the 1200 px container — **left column (~380 px):** eyebrow, `<h2>` "Loved on Google Maps", **4.6 ★ · 95 Google reviews**, the Maps button; **right (~800 px): 2 × 2 masonry at natural width** (2 × 390 + 20 px gap fills it exactly; heights 155 + 245 and 149 + 225 balance the columns). Tablet: heading above, 2 × 2 grid. Mobile: heading, then a **horizontal swipe row, one card per view with the next peeking** (358 px content width ≈ 92–94 % scale — text stays ≈ 13 px).
- **Background:** the screenshots have white backgrounds, so use the **cream band (`#f9f8f5`)** with each image in a white card (12 px radius, hairline `border`, soft shadow) — not a white band, where the images would disappear.
- **Never scale below ~90 %** (text legibility); don't force a 4-up row.
- Serve with `next/image` at explicit `width`/`height` (no layout shift). On 2× screens they're slightly soft — optional: re-capture at 200 % browser zoom.
- **Relative ages freeze** ("3 months ago", "Edited 8 years ago") and will go stale — re-capture each quarter or crop the age line. `map-review-2.png` also shows hover underlines on the name/meta line (capture artefact) — worth re-capturing without hovering.
- Reviewer names/photos/review counts are visible; they're public on Google — remove any review on request.
- **Optional upgrade (owner decides):** the same four reviews as **text cards** (name, ★★★★★, quote, small "Google" mark) are sharper on every screen and need no alt-text workaround. With light screenshots this is now a nice-to-have, not a recommendation.
- **Copy rule (D24):** the reviews use the word "wholesale"; our own headings and body copy do not — we say "bulk orders" and "school lists" only.

### Quick category row
~8–10 curated **top-level** categories ordered by `displayOrder`; square tiles (≈ 76 px) with label; swipeable on mobile (4th tile peeks as a scroll cue). **Icons now** (Lucide, one per category slug); photos when the backend adds `Category.imageUrl` (spec 045 Part B). The header bar keeps the full taxonomy; the row is a visual shortcut, not a duplicate.

### Typography & colour
- Fraunces 600 for headings (Display 52/58, Section 34/42, Card 22/28); DM Sans for body/UI (Body 17/15/13, Label, Button, Nav). Hero card: Italianno + Jacques Francois unchanged. Minimum 11 px for badges/labels, 12 px for informational text; **category label 9 px on mobile only** (D15).
- Fix `body` font-family and the undefined `--ibd-dark` variable.
- Badges: SALE clay, NEW sage, LIMITED plum, HOT amber-muted; white text ≥ 4.5:1 (verify with a contrast tool during build).
- Tokens live in Tailwind v4 `@theme`; Figma variables `IBD / Color` mirror them.

## Phases

| Phase | Scope | Status |
|-------|-------|--------|
| 1 | Quick fixes: H-05, H-06, H-07, H-08, H-09, H-11, H-15, badge colours, H-17/H-18, delivery copy | ✅ Done 2026-10-11 (uncommitted) — see 043-Progress.md |
| 2 | Foundations: fonts (`next/font`: Fraunces, DM Sans), palette tokens, body defaults (H-12) | ✅ Done 2026-10-11 (uncommitted) — see 043-Progress.md |
| 3 | Hero: 3 slides, bulk/school CTAs, WhatsApp messages, taller desktop, animations, a11y (H-02, H-03, H-10) | ✅ Done 2026-10-11 (uncommitted) — see 043-Progress.md |
| 4 | Quick category row; remove bottom section (H-04) | ✅ Done 2026-10-11 (uncommitted) — see 043-Progress.md |
| 5 | Server-rendered sections: popular tabs, trust bar, bulk band + form, heritage, testimonials, visit-store (H-14, H-16) | ✅ Done 2026-10-11 (uncommitted) — form built behind `NEXT_PUBLIC_ENABLE_QUOTE_FORM` (off by default) + backend 045 |
| 6 | Header / footer / announcement (H-13, search field, Track order/My orders, Shipping & Returns + FAQ pages — **returns wording per H-18**); About page rating/customer-count (H-17) | ✅ Done 2026-10-11 (uncommitted) — About stats were fixed in Phase 1 |

Each phase: update `043-Progress.md`; after implementation write `043-homepage-upgrade-TEST-CASES.md`; run `npm run build` + tests before any push; no co-author trailers in commits.

## Figma
File **IBD Homepage Upgrade — Concepts (spec 043)** (key `XSO0okIr3wVP2n1SmifgpO`), Starter plan (3 pages max):
- **Homepage — Desktop:** full 1440 px page + a design-notes column. ✅
- **Hero slides + Foundations:** 27 icon components, buttons, `ProductCard`, `CategoryTile`, `TrustItem`, `ReviewShot`; the three hero slides; the quote-request form. ✅ (`hero-slides-before-title-fix.png` predates a heading-width tweak on slides 2–3.)
- **Homepage — Mobile (390 px):** ⬜ **not built** — the Figma MCP tool-call limit for the Starter plan was reached. Resume after the limit resets or the plan is upgraded; the mobile rules above (and the spec) are the source of truth until then.
- Renders: `043-assets/figma/`. All photos are placeholders.
- **Superseded by this spec (Figma not updated — tool-call limit):** the Testimonials section (Figma has three placeholder cards under a centred heading → now heading column + 2 × 2 light screenshots on cream, **4.6 ★ · 95**), the quote form's attachment drop zone (removed, D12), and the trust bar's "3-day returns" wording (H-18).

## Open questions
1. **School-lists slide photo.** Still a calm placeholder panel. Send the photo → upload to Cloudinary → one line in `components/hero/slides.ts` (`image: { src, alt }`).
2. **Turning the quote form on** (owner, after backend 045 is on production): run `prisma migrate deploy` on the production database, deploy the backend, then set `NEXT_PUBLIC_ENABLE_QUOTE_FORM=true` on the frontend and rebuild. Also confirm `ADMIN_EMAIL` is the inbox you read — inquiries are emailed there.
3. **Category photos:** quick-row tiles use icons until you add a photo per category (Admin → Categories → photo button, Cloudinary link).
4. **Backend finding for the owner:** `GET /products?includeInactive=true` works for any anonymous caller (lists soft-deleted products). Not changed; see backend spec 045 §7.
5. **Not verified (needs a login):** admin screens, checkout and account pages after the font/header/footer changes — they share the same components and the build passes, but nobody has looked at them.
6. **Announcement bar & page cache:** the free-delivery amount refreshes every 5 minutes, so a threshold change in admin appears within 5 minutes.

*Answered 2026-10-11:* return delivery fee (free for local Karachi deliveries — D26), returns list/refunds/courier rule, LCP fix, site-wide fonts (D28), delivery copy (D27), return window, rating claims, form priority, wording rule, mobile Figma, Cloudinary URLs, Google facts, `standard` threshold, go-ahead for Phases 4–6.

## Out of scope
Expiry-discount logic · verified-review system and delivery-email review link · Google reviews API · WhatsApp/newsletter sign-up · Instagram feed · Made-in-Pakistan tagline.

## Risks
- BLC image has baked-in text — crop/re-upload through Cloudinary (the Cloudinary MCP servers need authentication).
- Server-rendering product data changes loading behaviour (approved) — keep error/empty fallbacks and a skeleton-free first paint.
- Header/footer/announcement/skip-link changes affect every page — re-test `/products`, product detail, cart and checkout after Phase 6.
- Switching fonts shifts text metrics site-wide — Phase 2 needs a visual pass over checkout and admin pages.
