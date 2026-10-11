# 046 — Future add-on features (planning only)

**Status:** Planned for the future — **not scheduled, nothing to implement now** · **Recorded:** 2026-10-11 (owner)
**Related:** [045-ux-fixes-batch-1.md](./045-ux-fixes-batch-1.md) (what is being built first) · [044-site-audit-and-recommendations.md](./044-site-audit-and-recommendations.md) (where these ideas came from) · [043-homepage-upgrade.md](./043-homepage-upgrade.md)
**Progress:** [046-Progress.md](./046-Progress.md) (planning log; phases start only when the owner schedules one)

Each add-on will get **its own numbered spec** (frontend, and backend where needed) when it is scheduled. This file is the shared plan: what each one is, what it needs, how big it is, what must exist first, and what we still have to decide.

---

## 0. Summary

| # | Add-on | Needs backend? | Needs content/stock first? | Effort | Suggested order |
|---|---|---|---|---|---|
| A1 | **School-list shopping** | yes (lists, items) | yes (a few real lists) | L | 4 |
| A2 | **Bundles & kits** | yes (bundle model) | yes (kit contents + stock) | M–L | 3 |
| A3 | **Shop by brand** | yes (brand field) | yes (brand per product) | M | 2 |
| A4 | **Bulk price breaks on products** | yes (price tiers) | yes (owner's price rules) | M | 5 |
| A5 | **Same-day delivery cut-off message** | small (settings) | no | S | 1 |
| A6 | **Real category pages for SEO** | small | recommended (category copy) | M | 1 |
| A7 | **WhatsApp order updates** | yes (messaging service) | no (needs Meta approval) | M–L | 6 |
| A8 | **Seasonal landing pages** | yes (page config) | yes (season product picks) | M | 7 |

Also recorded here: **deferred UI items** (§9) and the **photography standard** (§10, "we'll see").

**Why this order:** A5 and A6 are small/medium, need no new stock, and help immediately (customer trust, search traffic). A3 gives A6/A8 more to build on. A2 and A1 need real content from the shop. A4 needs the owner's pricing rules. A7 depends on third-party approval (long lead time — can start the paperwork early). A8 reuses A6 and A2.

---

## A1. School-list shopping

**Goal:** a parent picks their school and class and gets the whole stationery list in the cart in one step — the productised version of today's "send us the list on WhatsApp".
**User story:** *"My child is in Class 5 at Beaconhouse Landhi — show me the list, let me remove what we already have, add the rest to the cart."*
**Scope (v1):**
- `/school-lists` → choose school → choose class → list page with every item, quantity, price, a checkbox per line, **"Add all to cart"**; unavailable items shown as "ask us" with a WhatsApp link.
- Admin: create/edit lists (school, class, year, items with quantities, optional substitutions), publish/unpublish; duplicate last year's list for a new year.
- Customers whose school isn't listed: "Send us your list" → the existing WhatsApp/quote route.
**Data sketch (backend):** `School`, `SchoolList` (school, class, academicYear, status), `SchoolListItem` (list, product/variant, quantity, note).
**Dependencies:** real lists from a few schools; products matching list items exist and are in stock; A6-style SEO page per school/list (indexable: "Beaconhouse Landhi class 5 book list").
**Risks:** lists change yearly (needs the admin duplication tool); brand-specific items ("Dux 12 colour pencils") must map to real products; substitutions.
**Open questions:** which schools first? Who maintains the lists — owner or staff? Do you want a "list ready on WhatsApp" confirmation message (A7)?

## A2. Bundles & kits

**Goal:** sell curated sets (Back-to-school kit, Office starter pack, Exam kit, gift hampers) and suggest "frequently bought together".
**Scope:**
- A **bundle** is a product with components (products/variants + quantities) and either a fixed price or "sum − discount".
- Bundle page: contents list with photos, saving shown ("You save Rs. 340"), stock = limiting component, add to cart as one line (components shown).
- **Frequently bought together** block on product pages (manual picks first, data-driven later).
- Optional gift wrap (from 045 Phase 6) works on bundles.
**Data sketch:** `Bundle`/`BundleItem` or `Product.type = BUNDLE` + `BundleItem`; order items store the component snapshot so stock decrements correctly.
**Dependencies:** accurate stock per component; A8 uses kits for seasons.
**Risks:** stock accounting for components, price display when a component price changes, returns of part of a bundle (policy wording).
**Open questions:** fixed price or discount on the sum? Can customers swap an item inside a kit?

## A3. Shop by brand

**Goal:** `/brands` and `/brand/dux` pages; brand filter on `/products`; brand shown on cards and product pages (Dux, Casio, Shenghan, Dollar…).
**Scope:** brand field on products, admin brand management (name, slug, logo, short description), brand landing page with that brand's products, brand in structured data and product titles.
**Data sketch:** `Brand` table + `Product.brandId` (nullable, additive migration); bulk-assign tool in admin (many products → one brand).
**Dependencies:** every product needs a brand set (content task); logos (Cloudinary).
**SEO:** brand pages are strong search targets ("Casio calculator Karachi").
**Open questions:** products with no brand ("Generic")? Show brand logos on the homepage?

## A4. Bulk price breaks on product pages

**Goal:** show quantity pricing on the product ("1–11: Rs. 950 · 12–49: Rs. 900 · 50+: ask for a quote") that connects the bulk band to real selling.
**Scope:** per-product (or per-category default) price tiers; product page table; cart/checkout recalculate as quantity changes; "Need more? Get a quote on WhatsApp" with the product pre-filled; admin editor for tiers.
**Data sketch:** `PriceTier` (product/variant, minQty, unitPrice) — the server computes the price (the client never sets it); order items store the applied unit price.
**Dependencies:** the owner's rules (which products, how deep the discount, whether promo codes stack).
**Risks:** interaction with sale prices and promo codes (define precedence once: *lowest price wins, no stacking* is the safest default); wrong tier display if variants have separate prices.
**Open questions:** tiers per product or per category? Do tiers apply to guests and customers equally?

## A5. Same-day delivery cut-off message

**Goal:** a clear promise like *"Order before 4:00 pm for delivery tomorrow"* / *"Ordering now → delivered by Friday"*, from real rules.
**Scope:** settings in admin (cut-off time, working days, closed days/holidays, standard 2–4 day window from 045 D1); message computed on the **server in Pakistan time** (so a visitor's device clock/timezone cannot change it); shown on the product page, cart, checkout and optionally the announcement bar. If same-day/next-day isn't offered it simply shows the standard estimate ("Delivered in 2–4 business days").
**Data sketch:** small `StoreSettings` (or reuse an existing settings/shipping config) — additive.
**Dependencies:** the owner defines the cut-off and whether same-day/next-day really exists (Overnight Delivery today is "next business day", Rs. 400).
**Risks:** a promise we then miss — wording must follow what the shop can really do; holidays.
**Open questions:** cut-off time? Which days? Does the message depend on the shipping method chosen (standard vs overnight)?

## A6. Real category pages for SEO

**Goal:** category URLs that Google can rank: `/category/office-supplies`, `/category/office-supplies/staplers-punches`, instead of `/products?category=Office Supplies`.
**Scope:**
- Server-rendered category page: unique `<title>` and description, an `<h1>`, a short intro (admin-editable text), sub-category chips, breadcrumb (+ `BreadcrumbList` JSON-LD), product grid with the same filters, `ItemList` JSON-LD, canonical URL.
- **Filters stay on the page but don't create indexable duplicates** (`?sort=`, `?price=` → canonical to the clean category URL; the page itself is indexable).
- **Redirects** from the old `/products?category=…` URLs (301) so nothing breaks; footer, header, quick-row and breadcrumbs link to the new URLs; all in `sitemap.xml`.
- Same treatment for **collection pages** (`/featured`, `/new-arrivals`, `/locally-made`).
**Data sketch:** categories already have slugs (`/categories/slug/:slug` exists); add `description`/`seoTitle` fields if missing (additive).
**Dependencies:** intro copy per category (can start with a template and refine); category photos (admin photo field exists).
**Risks:** thin pages for categories with 1–2 products (hide or `noindex` until a minimum, e.g. 4); duplicate content between parent and child pages.
**Open questions:** wording owner for the category intros? Minimum products before a category page is indexed?

## A7. WhatsApp order updates

**Goal:** customers get order updates on WhatsApp (their preferred channel) as well as, or instead of, email: *order received → confirmed → payment verified → shipped/out for delivery → delivered*.
**Scope:**
- **Opt-in at checkout** ("Send my order updates on WhatsApp"), stored per order/customer with timestamp (consent is required).
- A backend **messaging service** sending pre-approved **WhatsApp Business template messages** from the existing order status transitions (the email notifications already hook those points); email stays as the fallback and for receipts.
- Customer reply handling: "Reply HELP to chat with us" → opens the normal WhatsApp conversation (humans reply; no chatbot in v1).
- Admin: a log of sent messages and failures (like the existing email log), a resend button.
**Provider options:** Meta **WhatsApp Business Cloud API** directly (cheapest, needs Meta Business verification and template approval) or a reseller such as Twilio (faster start, higher per-message cost). Decision needed before the spec.
**Dependencies:** a WhatsApp Business account tied to the shop number, **Meta business verification** and **template approval — start early, it has a lead time of days to weeks**; budget for conversation fees; privacy policy wording about messaging.
**Risks:** message delivery depends on the customer's opt-in and Meta's rules; template wording is fixed after approval; the short order number (045 Phase 5) should exist first so messages read "Order IBD-1042".
**Security:** never send card/OTP details (existing policy), webhook signature verification, rate limits, no PII in logs.
**Open questions:** provider? Which events? Include a "track my order" link? Opt-in default off or on?

## A8. Seasonal landing pages

**Goal:** campaign pages that capture seasonal searches and give the homepage something timely: **Back to school**, **Exam season**, **Ramadan stationery**, **Office restock**, **Gifts/Eid**.
**Scope:** an admin-managed **landing page** (slug, title, hero image/colour, intro text, optional countdown/dates, blocks: product picks by category/tag/manual, bundles (A2), school-list entry (A1), FAQ), publish window (starts/ends) so pages switch on and off themselves, SEO fields, sitemap entry, homepage banner that links to the current campaign.
**Data sketch:** `LandingPage` + ordered `LandingBlock` (type + config JSON) — additive.
**Dependencies:** stock and photos for the season; A6 (page infrastructure/SEO conventions), A2 (kits) and A1 (lists) make these pages much stronger; keep old campaign URLs live all year (evergreen URL like `/back-to-school`, content refreshed each season).
**Risks:** stale campaigns left live (the end date handles it); overpromising stock.
**Open questions:** who edits the pages? How many seasons per year?

---

## 9. Deferred UI items (owner: "later")
- **SALE badge policy** — today nearly every product shows SALE because all have a discount; decide a rule (e.g. show "% OFF" only; SALE only for named campaigns/clearance).
- **Empty star ratings** — hide stars/"(0)"/"0.0 · 0 reviews" and the rating filter until a product has at least one review.
- **Homepage category carousels** (Office Supplies, School Supplies, …) — wait until the catalogue is filled (School Supplies had 5 products on the dev database).
- **School-lists hero slide photo** (placeholder today) and the temporary Google-review screenshots → replaced by real reviews with photos later.

## 10. Photography standard (owner: "we'll see")
No decision yet. Recorded because it affects the look of every listing: product photos currently vary in background colour and several have supplier banners baked in. A consistent standard (square, white or light-grey background, the product only, 1200 × 1200, Cloudinary `c_pad,b_white` for existing images) would be the largest visual upgrade available. Options to discuss later: re-shoot in-shop, automatic Cloudinary background cleanup for existing images (AI transformations cost credits), or a supplier-photo rule for new products.

## 11. Cross-cutting rules for every add-on
- Backend changes are **additive migrations**, dev database first; production `prisma migrate deploy` is a separate approved step.
- Prices, fees and eligibility are decided **on the server**, never trusted from the browser.
- Each add-on gets: its own spec, a progress file, an API doc (backend), a test-case file, a `DOCUMENTATION.md`/PRD update (backend), and is checked at 320 / 375 / 768 / 1440 px.
- Only true claims in customer-facing copy (spec 043 rule).
- Anything that adds a public page also adds sitemap + metadata + structured data, and is checked against the CSP.
