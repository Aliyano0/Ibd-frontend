# 045 — UX fixes, batch 1 (incl. short order numbers, admin shell, gift wrap)

**Status:** In progress — Phases 1–2 and the two-column grid (3.1) implemented 2026-10-11 (uncommitted, see Progress); every open question answered by the owner 2026-10-11
**Source:** findings Q1–Q18 and the admin notes in [044-site-audit-and-recommendations.md](./044-site-audit-and-recommendations.md)
**Branch:** `045-ux-fixes-batch-1` (from `043-homepage-upgrade`)
**Progress:** [045-Progress.md](./045-Progress.md) · **Future ideas (not in this spec):** [046-future-addons.md](./046-future-addons.md)
**Backend:** phases 4 and 5 (order numbers, gift wrap) need backend work → a backend spec `046-…` is created in `ibd-backend/specs/` when those phases start (backend rules: PRD requirement, `DOCUMENTATION.md`, API doc, test-case file).

---

## 1. Decisions (owner, 2026-10-11)

| # | Decision |
|---|---|
| D1 | **Standard delivery = 2–4 business days**, the same wording everywhere. |
| D2 | **Short order numbers in the format `IBD-AB000`** (two letters + three digits), **random but unique** — replace the 25-character IDs that customers and the owner see. |
| D3 | **`/products` on phones becomes a two-column grid** (compact cards). |
| D4 | **SALE badges and empty-star ratings are NOT part of this batch** — improved later (listed in 046 as deferred). |
| D5 | **Admin loses the storefront chrome** — no customer header, category bar, announcement bar, footer or WhatsApp button inside `/admin`. All dashboard improvements are the **last phase** (Phase 6). |
| D6 | "Test Notebooks" category exists **only in the dev database** (left by a test); production is clean → no action. |
| D7 | **Free packaging stays** (it is real). **New: optional gift wrap, Rs. 200**, chosen on the product page. **Agreed (owner, 2026-10-11):** fee **per product line**; chosen **per product in admin**; optional **short printed message** (about 120 characters); **one standard wrap style**. **Also agreed:** the fee is its **own field on the order** (not mixed into goods), does **not** count toward the free-delivery amount, is **refunded if the order is cancelled before wrapping**, and **a wrapped item is not returnable** (§7). |
| D11 | **Category URLs are lower-case everywhere** (the sitemap and canonical tags already are; `proxy.ts` redirects the rest). Every internal link now goes through one helper, `categoryPath()` in `lib/collections.ts` (footer, header category bar, search, homepage quick row, product-page breadcrumb/links, `BreadcrumbList` markup, sitemap, canonical) so crawlers and visitors never take a 301 hop. |
| D13 | **Every additional feature has an on/off switch stored in the database**, managed in Admin → Features (gift wrap is the first). Features ship OFF. |
| D12 | **A new `MODERATOR` role** (beside `ADMIN`) may see the dashboard; ordinary customers/`USER` accounts may not. Exactly what a moderator may *do* is defined at the start of Phase 6 (proposal in §8.1). |
| D8 | Photography standard: "we'll see" — no work in this batch. |
| D9 | Out of this batch, recorded in 046: school-list shopping, bundles/kits, shop by brand, bulk price breaks, same-day cut-off message, real category pages, WhatsApp order updates, seasonal landing pages. |
| D10 | The pages in the `(protected)` folder (cart, login, register, forgot/reset password, verify email, checkout) are already kept out of Google by `robots.txt` and a `noindex` tag — they still get proper **browser-tab titles** (Phase 1). `/track-order` is outside that folder, so it now carries an explicit `noindex` too. |

## 2. Phases

| Phase | Scope | Status |
|---|---|---|
| 1 | Content & consistency: delivery wording (D1), tab titles (incl. collection and category views), lower-case category URLs (D11), Terms/Privacy layout, price format, manifest icons | ✅ done 2026-10-11 (delivery wording, tab titles, lower-case URLs, Terms/Privacy layout, price format, manifest icons) |
| 2 | Accessibility: `<main>`, control names, headings, tap targets, WhatsApp button | 🟡 storefront ✅ (verified by re-audit) · **admin screens deferred to Phase 6** (they are rebuilt there) |
| 3 | Mobile UX: two-column `/products` (D3), product page, cart, checkout, track-order help | ✅ done 2026-10-11 (two-column grid, product page, cart, checkout, track-order help) |
| 4 | **Short order numbers** `IBD-AB000`, random unique (D2) — backend + frontend + emails | ✅ built 2026-10-11 (backend spec 046, dev DB migrated; production migration pending) |
| 5 | **Gift wrap option** (D7) + **Admin → Features on/off switches** (D13) — backend + frontend | ✅ built 2026-10-11 (backend spec 047, dev DB migrated; production migration pending; ships **off**) |
| 6 | **Admin: shell without storefront chrome + every dashboard improvement + orders/products polish + MODERATOR role** (D5, D12) | ✅ built 2026-10-12 (backend spec 048, dev DB migrated; production migration pending) |
| 7b | **Gift-wrap filter + "pending" banner in Admin → Orders** (owner suggestion) | ✅ built 2026-10-12 (§8c) |
| 7 | **Homepage "Pay online, safely" section**, switchable by an env variable (owner request 2026-10-12) | ✅ built 2026-10-12 (§8b); ships **off** |

Each phase: update `045-Progress.md`; after the last phase write `045-ux-fixes-batch-1-TEST-CASES.md`; run `tsc`, `vitest`, `npm run build` before any push; no co-author trailers.

---

## 3. Phase 1 — content & consistency

### 3.1 Delivery time: 2–4 business days (D1) — ✅ done 2026-10-11
Today the customer sees two different promises: cart/checkout show "Delivery within **2-3** business days" (text stored on the *Standard Delivery* shipping method in the database); Terms §6.2 and my `/faq` and `/shipping-and-returns` pages say "**2–5**".
- **Code:** one constant `STANDARD_DELIVERY_DAYS = "2–4"` in `lib/business.ts`, used by `/faq`, `/shipping-and-returns` and Terms §6.2 (bump its "Last updated" date). Privacy/Terms "2-3 business days" about *replying to enquiries* are a different promise and stay.
- **Data (owner action):** edit the **Standard Delivery** method's description in Admin → Shipping to "Delivery within 2-4 business days". The cart/checkout read that text from the database. I update the dev database; **production must be edited by the owner in the admin screen** (no migration needed).
- **Test:** grep the built site for "2-3 business" / "2–5 business" — none left in delivery context.

### 3.2 Browser tab titles (Q3) — ✅ done 2026-10-11
**What this is:** the text on the browser tab, in bookmarks, history and Google results. These pages currently show the generic *"Premium Stationery & Office Supplies in Pakistan | Iqbal Book Depot"* instead of their own name, so several open tabs look identical:

| Page | Should be |
|---|---|
| `/cart` | Your Cart \| Iqbal Book Depot |
| `/login` | Sign in \| Iqbal Book Depot |
| `/register` | Create account \| Iqbal Book Depot |
| `/forgot-password` | Reset your password \| … |
| `/reset-password` | Choose a new password \| … |
| `/verify-email` | Verify your email \| … |
| `/track-order` | Track your order \| … (plus an explicit `noindex`) |
| `/checkout` | Checkout \| … |
| `/products?collection=featured` (and `new-arrivals`, `locally-made`) | Featured products / New arrivals / Locally made \| … (today it keeps "Shop All Products…") |
| `/products?category=Office Supplies` | Office Supplies — Stationery \| … (today lowercase: "office supplies - Stationery Products") |
| all 9 `/admin/*` pages | "Orders — Admin", "Products — Admin", … — **done in Phase 6** with the admin rebuild |

**How:** these are client components, which cannot export `metadata`. Add a thin server `page.tsx` wrapper (or `layout.tsx`) per route that exports `metadata` and renders the existing client component. Auth/cart/admin pages also get `robots: { index: false }` (already blocked in `robots.txt`).

### 3.2b Lower-case category URLs (D11) — ✅ done 2026-10-11
The sitemap and canonical tags already used lower-case category URLs (what Google expects), and `proxy.ts` 301-redirects a mixed-case `?category=`. But the site's own links still pointed at the mixed-case form (`/products?category=Office%20Supplies`), so every click from the footer, header, search, homepage tiles and product pages went through a redirect, and the product-page breadcrumb markup told Google the non-canonical URL.
- **One helper** `categoryPath(name)` in `lib/collections.ts` → `/products?category=office%20supplies` (trimmed, lower-cased, encoded). Used by the sitemap, the canonical tag, the footer, `CategoryBar` (3 links), `SearchModal`, `QuickCategoryRow`, `ProductDetailClient` (3 links) and the product page `BreadcrumbList`.
- The page still shows the real name ("Office Supplies") — looked up from the category list (`displayCategoryName`).
- **Test:** `tests/unit/collections.test.ts` (helper + name lookup).

### 3.3 Other consistency items — ✅ done 2026-10-11
- **Terms and Privacy** (Q15): same container (`max-w-300`, 144 px start) and hero style as the other pages; keep the section index.
- **Price format** (Q17): one helper `formatRs()` everywhere (quick view shows "Rs. 950.00 / Rs. 1500.00" today; cards show "Rs. 950").
- **Manifest** (Q18): add `purpose: 'any'` icons next to the maskable ones.

**As built (3.3):** **Price format** — one `formatRs()` (`lib/shipping.ts`, hand-grouped so server and browser always agree; accepts API strings) now writes every customer-facing price as `Rs. 1,500` / `Rs. 950` (cards, list cards, quick view, variant selector, product page, header cart total, cart, checkout, account orders, track order) — no more `Rs. 1500` next to `Rs. 1,500` or `Rs. 950.00`. **Terms & Privacy** — cream background, heading font, the site container (`max-w-300`, 24 px sides), rounded cards; text unchanged. **Manifest** — every icon declared for both `any` and `maskable`. Tests: `tests/unit/collections.test.ts` (8 pass).
**Found and fixed while here:** the account order page showed invented delivery estimates ("Within 7 / 5 / 2–3 business days" by status) → now the standard 2–4 business days; the dev DB's standard shipping method also has a separate **Estimated delivery (`duration`)** field that still said "2-3 business days" and is what the cart reads — updated on dev. **Owner action on production: edit both fields (Description and Estimated delivery) of Standard Delivery in Admin → Shipping.**

**As built (titles):** a small server `layout.tsx` per route (cart, login, register, forgot-password, reset-password, verify-email, checkout, track-order) sets `metadata.title`; the `(protected)` group layout already adds `noindex`. Collection and category titles come from `generateMetadata` in `app/products/page.tsx` using `lib/collections.ts` (shared labels, plus a category-name lookup because `proxy.ts` lower-cases `?category=`). Verified over HTTP: every title above, `Office Supplies — Stationery Products` for both `office supplies` and `Office Supplies`, and the `robots` meta tags.

## 4. Phase 2 — accessibility gaps (what they are, exactly) — ✅ storefront done; admin in Phase 6

"Accessibility gaps" = places where someone using a **screen reader, keyboard, or a finger on a phone** is blocked or confused. Found in the audit:

| Gap | Where (file) | Fix |
|---|---|---|
| **No page "main" landmark** on ~12 pages — screen-reader users can't jump to the content, and the "Skip to main content" link lands on a plain `div` | root layout wraps content in `div#main-content`; the product page, about, cart, auth pages, track-order, order status and the 404 have no `<main>` | One `<main id="main-content">` in the root layout; remove the `<main>` some pages add themselves |
| **Controls with no name** — a screen reader says only "button" or "combo box" | `/products`: the sort `<select>` (`ProductsPageClient.tsx:243`), grid/list toggle buttons (`:269`, `:275`), filter and remove-chip buttons (`:254`, `:585`, `:810`); login/register: the password show/hide buttons; `/user/settings`: inputs in `AccountShell.tsx` (~`:1627`, `:1746+`); admin product forms and the admin orders sort `<select>` | `aria-label` (or visible `<label>`) on each; `aria-pressed` on the grid/list toggle |
| **Heading levels skip** (h1 → h3) | `/products`, all account tabs, admin orders/shipping | Correct the levels |
| **Empty cart has no `<h1>`** | `/cart` | Add the heading in the empty state |
| **Tap targets too small** (fingers miss them) | breadcrumb links (16 px tall), auth-page links, order "Copy" (30 px), admin Edit/Delete (16 px) | Minimum 32 px (44 px for primary actions) via padding, not size change |
| **Floating WhatsApp button covers content** — the desktop pill sits over text and photos; on phones it covers product titles | `components/Header.tsx` (bottom) | Compact round icon on every size; hidden on checkout; clear of the new sticky add-to-cart bar |

Not changed here: the 9 px category labels (owner decision earlier). Colour contrast and screen-reader behaviour were **not measured** in the audit — a follow-up check with a tool (axe) is added to the test cases.

**As built (storefront):** one `<main id="main-content">` in the root layout (the nested `<main>` elements became `div`s); ~80 form labels linked to their fields with `htmlFor`/`id` (login, register, reset/forgot password, track order, account settings and addresses, product forms, variant tools, admin forms); names on the sort select, grid/list toggle (`aria-pressed`), clear-search, remove-filter chips and the password show/hide buttons (now 32 px+); `Breadcrumb` landmark + 32 px link targets; `.tap-link` helper for small links; heading order fixed on `/products` and the account tabs; the empty cart has an `<h1>`; the WhatsApp button is a compact round icon (`components/WhatsAppFloat.tsx`), hidden on checkout and admin. **Also found and fixed:** the `/products` category/rating filters and the in-stock switch were click-handler `div`s, not controls — unusable by keyboard or screen reader; now real hidden inputs (`role="switch"` for in-stock), verified with keyboard only. **Deferred to Phase 6 (admin rebuild):** admin heading levels, 16 px Edit/Delete targets, the remaining unlabeled admin controls. **Still open (small):** group labels on the colour/size selectors on the product page are `<label>`s that do not point at one control (to be turned into `role="group"` + `aria-labelledby`).

## 5. Phase 3 — mobile UX

### 5.1 Two-column product grid (D3) — ✅ done 2026-10-11
- **Owner decision:** reuse the homepage (Featured / New arrivals) card on phones — square photo, 2-line title, price, and a **separate full-width "Add to Cart" row at the bottom** (no round "+" button).
- `/products` grid view, below `sm` (640 px): `grid-cols-2 gap-3`; `ProductGridCard` takes the compact layout on phones (square image, `p-2.5`, 2-line title, price over a full-width 44 px button) and keeps its current roomier layout from `sm` up (2 columns to 1279 px, 3 from `xl`). Category label kept (9 px per earlier decision), badges unchanged (D4).
- **As built / verified (Playwright, dev DB, 9 products):** 2 columns at 320 / 375 / 414 / 768 px, 3 at 1440; no horizontal overflow; equal card heights per row; no console errors; 0 small tap targets inside cards below `sm`; page height at 375 px ≈ 3,550 px (was ≈ 5,500 px before, in the audit).
- Equal card heights per row (container queries already used on the homepage); first row's images eager.
- List view stays available (toggle) as the one-per-row option.
- Verify at 320 / 375 / 414 / 768; expected page height for 9 products: ~5,500 px → ~2,400 px.

### 5.2 Product page on phones (Q11) — ✅ done 2026-10-11
Tabs row scrolls without clipping (or wraps) so "Reviews" is readable; breadcrumb on one line (truncate the product name); **sticky bottom bar** with price + Add to Cart appears after the main button scrolls out of view (and sits above the WhatsApp icon); trust badges replaced with confirmed facts (Q16): *Cash on delivery · 3-day returns · Free delivery over Rs. 1,200 · Free packaging*. Gift wrap option arrives in Phase 5.

**As built:** breadcrumb on one line ("Home / Category / Product name…", the "Products" crumb is shown from 640 px up); tabs row spans the full width and is no longer clipped ("Reviews (0)" readable at 320 px; `tablist`/`tab` roles); **sticky bottom bar** (phones only) with price + the same Add to Cart button, shown once the main button has scrolled out of view and hidden again at the end of the product content so it never covers the footer; the WhatsApp icon lifts above the bar (`body[data-sticky-cta]`); trust badges replaced with the confirmed facts — *Cash on delivery · 3-day returns · Free delivery over Rs. 1,200 (read from the standard shipping method) · Free packaging*; colour / size / other option groups are now `role="group"` with `aria-labelledby` (the Phase 2 follow-up). Verified at 320 / 375 / 768 / 1440: no overflow, no console errors.

### 5.3 Cart (Q9) — ✅ done 2026-10-11
Align the column headers with their cells; stop truncating the product name when there is room; add spacing so **Total never touches the Proceed to Checkout button**; keep the free-delivery progress bar.
**As built:** header columns and cells share one grid (`minmax(0,1fr) 5.5rem 8rem 6.5rem 2.5rem`) so they line up; names wrap to two lines instead of `…`; unit prices use `formatRs`; space above *Proceed to Checkout* (the link was inline so its margin was ignored); mobile remove button 40 px; trust labels now say "2–4 days delivery" and "3-day returns".

### 5.4 Checkout — ✅ done 2026-10-11
Field order → Full name, Phone, Email, Street address, City, Postal code, Province (postal code currently comes before street address). Phone helper text "03xx xxxxxxx". Hide the announcement bar, category bar and footer links on checkout, login and register (focus pages). *(Desktop checkout was not viewed in the audit — it is checked as part of this phase.)*
**As built:** field order Full name → Phone → Email → Street address → City → Postal code → Province (verified in the page); phone placeholder "03xx xxxxxxx" with `tel` keyboard; announcement bar, category bar and footer are left out on `/checkout`, `/login` and `/register` (`components/HideOnFocusPages.tsx`); the "Save address", "Billing same as shipping" and "Create an account" checkboxes were click-handler `div`s (not keyboard/screen-reader operable) → real inputs; the shipping method no longer prints the same delivery time twice ("Next business day" / "Next business day delivery").

### 5.5 Track order — ✅ done 2026-10-11 (wording updated again in Phase 4)
Help text "Your order number is in your confirmation email, e.g. IBD-1042", a WhatsApp help link; wording follows Phase 4.
**As built:** placeholder "Copy it from your confirmation email", help text linked to the field (`aria-describedby`) and a WhatsApp link ("Can't find it? Message us on WhatsApp") with a prefilled message.

## 6. Phase 4 — short order numbers `IBD-AB000` (D2)

### 6.1 What exists today
`Order.orderNumber String @unique @default(cuid())` — a 25-character ID, e.g. `cmuoxklji0002p6zpqjka76ee`. It is shown to customers and the owner and used in: all order emails (subjects, bodies, `…/track-order?orderNumber=…` links), the Track-order form, admin lists and search, payment-verification screens, and — **security-relevant** — as half of the **guest proof** (`email` + `orderNumber`) for tracking an order and for payment-intent/status calls (XPay spec §5.2b/§9.4). Because the ID is unguessable, it acts as a second secret.

### 6.2 Design (keeps that security)
**Add a new human number; keep the secret.**
- New column `Order.displayNumber String @unique` — format **`IBD-AB000`**: the prefix `IBD-`, **two letters** and **three digits**, e.g. `IBD-QK418`. **Random but unique** (owner choice): generated by the server when the order is created; on the rare collision (the unique constraint rejects it) a new code is drawn and the insert retried (a few attempts, then an error that is logged). 576,000 possible codes — plenty for this shop; the spec adds a one-line alarm in the logs if more than 5 retries are ever needed (a sign the space is filling up) so the shape can be extended (e.g. a third letter) before it matters.
- **Look-alike characters (owner confirmed):** the letters **I and O are never used**, and codes are **upper-case only**: 24 letters × 24 letters × 1,000 numbers = **576,000** codes (e.g. `IBD-QK418`), so nothing is misread (I/1, O/0) when read aloud on WhatsApp. When matching typed input, `i`/`o` are not special-cased — such a code simply does not exist.
- Random means the number **does not reveal how many orders you get** and cannot be guessed by counting — a benefit over a counter.
- `orderNumber` (the cuid) **stays** as the internal/secret reference: email deep-links (`track-order?orderNumber=…`), XPay guest proof and existing records keep working unchanged.
- **Customers and the owner see `displayNumber` everywhere a human reads it:** emails (subject + body), order success/pending pages, account order list, admin lists/detail/search, payment-verification, WhatsApp messages. Order IDs in URLs stay internal.
- **Track-order form:** accepts the short number (`IBD-QK418`, `qk418`, `#QK418`, any case, with or without the `IBD-` prefix) **+ email**, and still accepts an old long number for old orders.
- **Backfill:** every existing order gets a random unique code by a migration; nothing is deleted or renumbered afterwards.

### 6.3 Security trade-off and mitigations (must ship together)
A short number is guessable, and "email + number" is how a guest looks up an order. So:
1. The **form lookup** (short number + email) is rate-limited (suggest 10 / hour / IP and 5 failures / email) and always answers with the **same message** for "no such order" and "wrong email" (no enumeration).
2. Email links keep using the **unguessable** reference, so "Track my order" in an email is one tap and never relies on the short number.
3. The **payment-intent / payment-status** calls keep using the secret `orderNumber` as proof (the checkout already holds it in state; customers never type it).
4. Random codes (D2) are not guessable by counting, and the lookup still needs the customer's email, so guessing a valid pair across 576,000 codes is impractical under the rate limit above.

### 6.5 As built (2026-10-11)
- **Backend** (spec `ibd-backend/specs/046-short-order-numbers.md`): `orders.display_number` (`NOT NULL`, unique) + migration with a random-code backfill (dev DB: 59 orders → 59 distinct valid codes); `src/utils/order-number.ts` (`crypto.randomInt`, no I/O, 576,000 codes, parser for any typed form, collision redraw with a warning past 5 draws); `createOrder` draws the code before the insert (a unique violation inside a Postgres transaction would abort it; the unique index remains the guarantee); `POST /orders/track` accepts the short number in any form **or** the old long reference, email always required and matched case-insensitively, one generic 404; new **per-email limiter** (10 failed lookups / hour, successes not counted) next to the per-IP one (5 / 15 min); every order email shows the short number and its tracking link prefills it; order lists, payment-verification, promo stats and the XPay status view return `displayNumber`.
- **Kept as designed:** the long `orderNumber` is still the secret used for XPay payment proof and the order record; the gateway reference is unchanged.
- **Frontend:** `lib/orderNumber.ts` (`humanOrderNumber`); checkout success screen, bank-transfer redirect and pending page, XPay panel/failure texts, account order list/detail, admin orders (display + search by short number) and payment-verification (list, history, receipt viewer), Track Order page (placeholder "e.g. IBD-QK418", result heading). The success screen's "Track Order" link used a wrong query key (`?order=`) and now uses `?orderNumber=`.
- **Tests:** backend 19 + 8 + 2 + 3 new unit tests, `order-placement.db` asserts the format on a real created order; frontend `orderNumber.test.ts`.
- **Production rollout:** run `prisma migrate deploy` together with the backend deploy (the column is `NOT NULL`, so old code cannot insert an order after the migration).

### 6.4 Work
Backend: Prisma migration (column + sequence + backfill), order creation, emails, admin search, track endpoint + limiter, tests, docs (PRD requirement, `DOCUMENTATION.md`, API doc, test cases) — new backend spec `046-short-order-numbers` when started. Frontend: show `displayNumber` in all listed places, Track-order input hint, admin search, types. Migration is **additive**; dev DB first, production `prisma migrate deploy` is a separate approved step.

## 7. Phase 5 — optional gift wrap, Rs. 200 (D7)

**Product page:** a checkbox *"Add gift wrap — + Rs. 200"* with an optional short printed message (about 120 characters), shown only when the product allows it. "Free packaging" stays the default standard packaging, so the label reads *"Standard packaging is free"* beneath it.
**Agreed rules (owner, 2026-10-11):**
- The fee is **per product line** — one Rs. 200 for that line whatever the quantity (5 notebooks wrapped together as one gift = Rs. 200).
- **Per product in admin:** a "Gift wrap available" switch on each product, **on by default**, so cheap or bulky items (e.g. A4 reams) can be excluded.
- **One standard wrap style**, with an **optional short printed message** (about 120 characters).
- The fee amount lives in **one setting** so it can change from Rs. 200 without a code change.
- **The fee is its own value on the order** (owner): `Order.giftWrapTotal` (sum of the line fees) next to subtotal/shipping/tax/total, so reports, refunds and the packing slip can read it directly. Each line also stores its own `giftWrapFee`.
- **Free-delivery amount counts goods only** — the Rs. 200 does not push an order over Rs. 1,200 (follows from keeping the fee a separate value).
- **Cancellation / returns (owner):** the fee is **refunded if the order is cancelled before it is wrapped**. **A wrapped item is not returnable** ("if we wrapped it, we won't take it back"). This must be stated **before the customer pays**: under the gift-wrap checkbox on the product page ("Wrapped gifts can't be returned"), in the cart/checkout line, and in Terms §returns + `/shipping-and-returns` + FAQ. The admin order screen gets a "wrapped" status flag so staff can tell whether a cancel is still free of the wrap fee.

**Data (backend):** `CartItem` and `OrderItem` get `giftWrap Boolean @default(false)`, `giftWrapFee Decimal` (snapshot of the fee at purchase) and `giftMessage String?`; `OrderItem.giftWrapped Boolean`-style packing flag is `OrderItem.wrappedAt DateTime?` (set by staff when wrapped); `Order.giftWrapTotal Decimal @default(0)`; `Product.giftWrapAvailable Boolean @default(true)`; order total = goods + shipping + tax + `giftWrapTotal`; the free-delivery threshold uses goods only.
**Where it shows:** cart line ("Gift wrap +Rs. 200"), checkout summary, order pages, emails, **admin order details (so it gets wrapped!)** and packing slip.
**Validation:** the client never sets the price — the server applies the configured fee; invalid combinations (product not wrappable) are rejected.
Backend spec when started; migration is additive.

### 7.5 Packer view
Built in Phase 5 (admin order details): each wrapped line shows a 🎁 box with the fee, the message to print, a *Wrapped / Not wrapped yet* badge and a **Mark as wrapped / Undo** button (hidden on cancelled orders); the order totals have a **Gift wrap** row. A printable packing slip is not built (no such feature exists today) — it can follow if wanted.

### 7.6 Feature switches (D13 — owner, 2026-10-11)
"Every additional feature we add, like gift wrap, gets an on/off switch stored in the database, controlled in the Admin panel." Built as **Admin → Features** (`/admin/features`): a list of features each with a switch, and a number field for the gift-wrap fee (Rs. 0–5,000). Backend: `store_settings` table + registry `src/config/features.ts` (future add-ons register one entry), public `GET /store-settings`, admin `GET /admin/features` and `PATCH /admin/features/:id` (backend spec 047). **Everything defaults to OFF.** The storefront reads the switch through `hooks/useStoreSettings` (one request per page load, cached 30 s; a failed request means "off", so a problem can only hide an option, never show one the owner has turned off).

### 7.7 As built (2026-10-11)
- **Product page:** `components/product/GiftWrapOption.tsx` (checkbox + fee, "Wrapped gifts can't be returned. Standard packaging is free.", message box ≤120 with counter) — shown only when the feature is on **and** `product.giftWrapAvailable`. Passed through `AddToCartButton` (`giftWrap`, `giftMessage`) for guests (local cart) and signed-in customers (server cart). Fixed on the way: the button's memo comparator ignored the new props.
- **Cart:** the same control per line (synced to the server cart for signed-in customers, message saved on blur); summary shows a separate **Gift wrap** row; free-delivery progress and promo use goods only (`useGiftWrapTotals`). A choice saved earlier is ignored — not deleted — while the feature is off.
- **Checkout:** summary shows the wrapped line + message and the Gift wrap row; `expectedTotal` and the draft payload include the wrap; resumed drafts keep the wrap only if the server says it is still allowed.
- **After purchase:** account order details, Track Order and admin order details show the wrap, the message, wrapped state and (customers) the cancel/return rule. Emails: see backend spec 047.
- **Admin:** per-product *Gift wrap available* checkbox (new + edit forms); **Features** page + nav entry.
- **Policy text:** Terms §7.3, Shipping & returns, FAQ.
- **Tests:** `tests/unit/giftWrap.test.tsx` (7); `tests/setup.tsx` mocks the settings action as "all features off". Verified in the browser at 375 and 1440 (product page → cart → checkout summary; Admin → Features switch on/off/on).

## 8. Phase 6 — admin: shell, dashboard and polish (D5) — the last phase

### 8.1 Remove the storefront chrome from `/admin`
Today `/admin/*` renders inside the root layout, so it shows the customer announcement bar, header, category bar, footer and the WhatsApp button around the admin UI (~220 px of wasted height, and confusing).
- **Approach: route groups.** Root layout keeps only `<html>`, providers and the skip link. A `(store)` group layout adds announcement bar + header + footer + WhatsApp button for storefront pages; `admin` sits outside it with its own shell. (A client-side "hide on /admin" switch would also work but still ships the chrome code and can flash on load — not chosen.)
- Admin shell: slim top bar (logo, **"View store ↗" link — owner confirmed**, user menu with Logout), left navigation (collapsible on phones), no category bar / footer / WhatsApp. Page title via metadata (Phase 1).
- **Roles (D12, owner):** add `MODERATOR` to the `UserRole` enum (additive migration, backend). Customers (`USER`) never see the dashboard. A moderator sees the dashboard and works orders. **Proposed permissions** (confirm at the start of Phase 6): *can* — view dashboard/reports, list and open orders, change order status, verify bank-transfer payments, mark gift items wrapped, view products and stock; *cannot* — change prices/delete products, manage users and roles, promo codes, shipping methods, categories, site settings, refunds. The frontend `proxy.ts` check becomes "ADMIN or MODERATOR may enter `/admin`", with every admin page and API route enforcing the narrower rights on the server (not only by hiding buttons). The owner promotes a user to moderator from the Users screen.
- Risk: moving ~25 route folders under `(store)`; imports use `@/…` aliases, so mostly file moves. Verified by a full page sweep like the audit.

### 8.2 Dashboard improvements — all of them are in this phase
Data already available from the backend: `/admin/dashboard/stats`, `/admin/reports` (daily/weekly/monthly), `/admin/products/low-stock`, admin orders, payment-verification queue. Plan:
1. **"Needs attention" panel at the top** — orders waiting to be confirmed, bank-transfer receipts to verify, low-stock products; each row links straight to the item. This is what the owner opens the dashboard for.
2. **Today strip** — orders today, revenue today, vs yesterday (small ▲▼).
3. **Revenue + orders chart** — last 7 / 30 days (line), from `/admin/reports`.
4. **Recent orders** list (last 8) with status chips, short order number (Phase 4) and a link; no need to open the Orders page for a glance.
5. **Low-stock list** (top 5) with a "restock" link.
6. **Top products** (this month) when the data is available.
7. **Calm palette** — replace the rainbow stat cards with the site's navy/clay/sage tokens; one accent for good, one for needs-attention.
8. **Mobile:** stats two per row (today eight stacked cards ≈ 1,500 px), "Needs attention" first.
9. **Quick actions** stay (Add product, View orders, Verify payments).
10. Empty/"no data yet" states instead of zeros ("No orders yet today").
Note: "Total customers 0 / New customers 0" showed on the dev database although users exist — check what the backend counts (likely "role USER only", and the dev users are admins) before showing it.

### 8.3 Admin orders and products
- **Orders:** the list shows each order collapsed with a **View Details** dropdown that expands the customer's address and items (owner confirmed; the audit saw only the collapsed state — the expanded state is reviewed in this phase). Improvements: short order number (Phase 4), "1 items" → "1 item", search by short number, quick status change from the row, date filter, copy-address / open-in-Maps / WhatsApp-the-customer buttons in the expanded view, print-friendly packing slip.
- **Products:** "In Stock" pill no longer wraps, 32 px+ Edit/Delete targets, "no photo" flag, inline stock edit, bulk actions later. Tables become cards on phones.

### 8.4 Accessibility items carried over from Phase 2
Admin heading levels (orders, shipping), 32 px+ Edit/Delete/row-action targets, names for every remaining admin control, per-page tab titles ("Orders — Admin"…). Checked with the same page sweep as the storefront.

### 8.5 As built (2026-10-12)
**Shell (§8.1).** *Deviation, same result:* instead of moving ~25 route folders into a `(store)` group (which would also have broken the `@/app/(protected)/…` import paths used by components and tests), the root layout wraps the announcement bar, header, category bar and footer in `components/HideOnAdmin.tsx`. They do **not mount** inside `/admin` (so no category fetch, no flash — the pathname is known during the server render); the WhatsApp button was already hidden there. `app/admin/layout.tsx` is rewritten: slim top bar (brand, role badge, **View store ↗** opening a new tab, name, Log out), desktop sidebar with `aria-current`, phone drawer (Escape closes, 44 px targets), nav filtered by role. `/admin` redirects to `/admin/dashboard`. Per-page tab titles ("Orders — Admin | Iqbal Book Depot", no-index) via tiny server layouts in each admin route folder.
**MODERATOR (D12).** Backend spec 048 (migration, `requireStaff`, route split, refunds admin-only, last-admin guard). Frontend: `lib/adminAccess.ts` (+ `proxy.ts`) lets a moderator open only the dashboard, orders, payment verification and the product list (view-only: no Add/Edit/Delete); every other `/admin/*` URL redirects to the dashboard; customers are redirected to the home page. Users screen: *Moderators* filter, a *Moderator* choice with a plain-language explanation of what it allows, role badges. The account page shows an *Admin/Moderator* badge with an **Open dashboard** link (until now there was no link to the admin area at all). **Permissions built exactly as proposed in §8.1** — to change one, move the route between the two groups in `ibd-backend/src/routes/admin.routes.ts` and the page in `lib/adminAccess.ts`.
**Dashboard (§8.2).** One call, `GET /admin/dashboard/overview` (new): (1) **Needs your attention** first — receipts to verify, confirmed orders waiting, gift wraps to do, out-of-stock / running low, each a link; a friendly "nothing needs attention" state; (2) today strip — orders and sales today with *yesterday's* figure beside them (**no ▲▼ arrows:** a half-finished day always looks "down", which would mislead); (3) 7/30-day sales chart (plain SVG, labels in HTML so they stay readable on phones, screen-reader table, "no sales yet" state); (4) latest 8 orders with short number, customer, items, status chip; (5) running-low list; (6) best sellers (30 days); (7) calm navy/clay/sage palette, one colour for "do this"; (8) stats two per row on phones; (9) quick actions (Add product only for admins); (10) empty states. **Karachi days** throughout. **"Total customers 0" explained:** it counted role-`USER` accounts only; the dev DB has 5 admins and 78 of 84 orders are guest orders. The card is now **Registered accounts** next to **Guest orders (30 days)**.
**Orders (§8.3).** Search also matches guest name/email/phone and the shipping name/phone; date range filter (Today / 7 / 30 days, Karachi days); "1 items" → "1 item"; labelled search/sort/clear controls; in the expanded view **Copy address · Open in Maps · WhatsApp customer · Call**; the gift-wrap packer box and **Mark as wrapped** (Phase 5). Status labels/colours moved to `lib/orderStatus.ts`. **Not built (deferred):** printable packing slip, inline status change from the collapsed row.
**Products (§8.3).** Status pill no longer wraps; 32 px+ Edit/Delete (`Link` + named buttons); "No photo" flag; view-only for moderators. **Deferred:** inline stock edit, bulk actions.
**Accessibility (§8.4).** Heading order fixed (h1→h2) on orders, products and shipping; icon-only buttons named (back, expand/collapse, edit/delete category), the In-stock toggle is a real `role="switch"`; targets ≥ 32 px on Categories, Users and Products. **Sweep result:** all 10 admin pages × 375 and 1440 px — unique title, one `<h1>`, no heading jumps, no unnamed controls, no targets under 32 px, no horizontal overflow, no console errors.
**Bug found on the way (backend):** one order row whose address was stored as a JSON object made the **whole admin order list answer 500**; parsing is now tolerant (spec 048 §5). Dev-DB cause: leftovers from test runs.
**Tests:** `tests/unit/adminAccess.test.ts` (6); backend `role-permissions.http.test.ts` (69), `admin-role-change.test.ts` (5), `dashboard-overview.test.ts` (7).

## 8b. Phase 7 — homepage "Pay online, safely" section (owner, 2026-10-12)
**Request:** a small homepage section saying transactions are secure, card details aren't stored, and that online payment (bank cards and JazzCash) goes through XPay — and it must be an **on/off switch controlled by a frontend environment variable**.
**What it says, and why each line is true**
| Line | Source of truth |
|---|---|
| "You type your details into XPay's secure form, not ours." | Card fields are served by XPay in a cross-origin iframe (`js.xstak.com`), observed on staging — backend `DOCUMENTATION.md` "PCI scope", Privacy §2.4 |
| "We never see or store your card details." | Our servers receive no card number/CVC/expiry — FAQ "Is it safe to pay by card?", Privacy §2.4, About |
| "Your bank may ask you to confirm the payment (3-D Secure)." | Privacy §2.4 ("where your bank requires it") — worded as *may*, not always |
| "XPay by PostEX, a PCI-DSS certified payment gateway in Pakistan" | Existing owner-approved wording, Privacy §2.4 |
| "Cash on delivery and bank transfer are always available." | Checkout payment step |
Deliberately **not** claimed: that *no* personal data is stored (name, address, phone and orders are — see the Privacy Policy), and no XPay logo (none supplied). Methods named: those the backend reports on (`GET /payments/xpay/config` → `methods`; card, JazzCash, Easypaisa, Google Pay are known); if there is no usable answer, "debit or credit card" and "JazzCash".
**The switch:** `NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS=true` shows it; anything else (default) hides it — `lib/features.ts` (`features.securePayments`), documented in `.env.example`, same pattern as `NEXT_PUBLIC_ENABLE_QUOTE_FORM`. `NEXT_PUBLIC_*` values are fixed at **build** time, so changing it needs a rebuild/restart. When off, the page doesn't call the XPay config endpoint at all. **The switch is authoritative:** it does not check whether XPay is live, so turn it on only when online payment is on in production (go-live order: flip `XPAY_ENABLED`, then this variable, then rebuild).
**Built:** `components/home/SecurePayments.tsx` (server component, after the bulk/school band and before the heritage section; stacks on phones, two columns on desktop; one `<h2>`, labelled method list, ≥44 px link); `lib/securePayments.ts` (`onlineMethodsToShow`: stable order, unknown methods ignored, default card + JazzCash); `getXpayAvailability()` server action in `app/actions/payment.ts` (5-minute cache so the homepage stays static — checkout still asks `getXpayConfig` uncached, so a kill switch takes effect there at once); `app/page.tsx`. Tests: `tests/unit/securePayments.test.tsx` (8). Checked in the browser with the switch on and off at 320/375/768/1440 px: on → visible, no horizontal overflow; off → absent from the page HTML.

### 8c. Phase 7b — gift-wrap view in Admin → Orders (owner suggestion, 2026-10-12)
**Idea:** a gift-wrap section at `/admin`, or a filter in `/admin/orders` with a "gift wraps pending" header. **Decision: the filter + header in Orders** — the *Mark as wrapped* button and the packer's message already live on the order, so the job is done in one place instead of a second screen.
- **Header:** an amber banner at the top of `/admin/orders` — "3 orders have gift wraps pending — wrap them before they ship." with **Show only these / Show all orders**; shown only while something is pending (or while the view is on, then "All gift wraps are done."). Hidden entirely when nothing is pending, so shops that never switch gift wrap on never see it.
- **Dashboard:** the "Orders with gift wrap still to do" card now opens `/admin/orders?giftWrap=pending` (the filtered view) instead of the full list.
- **Marking a wrap** refreshes the banner count straight away; an order drops out of the filtered view once its last wrap is done. Moderators can use it (same orders permission).
- **Finding wrapped orders afterwards (owner follow-up):** once the last wrap is done the banner is gone, so a permanent **Gift wrap** filter sits in the filter row (shown whenever any order was placed with gift wrap): *any order · To wrap (n) · Wrapped (n) · All gift-wrapped (n)*. Every gift-wrapped order also carries a badge in the list — *to wrap* (amber), *wrapped* (green), *not wrapped* (grey, for orders that shipped or were cancelled without it) or plain *Gift wrap* while still unpaid. "Wrapped" = every wrapped line on the order is marked wrapped. Backend: `giftWrap=any`.
- **"Still to do"** = a wrapped-gift line not yet marked wrapped, on an order that is **Confirmed or Processing** (shipped, delivered and cancelled orders don't nag). The backend uses one definition for both this filter and the dashboard count, so the two numbers always agree.
- **Bug fixed on the way (pre-existing):** the orders page asked the backend for orders with a malformed filter and the backend's default page size is 10, so the page only ever showed the **latest 10 orders** and the status buttons did not filter on the server (counts were of those 10). It now loads up to 100 orders (newest first) and filters by status in the browser, so the counts are real. **Limit:** beyond 100 orders the older ones are not listed; gift wraps pending are asked of the server separately, so they are never hidden by that limit. Real paging for the orders list is a candidate for a later batch.
- Files: `app/admin/orders/page.tsx`, `app/admin/dashboard/page.tsx` (link), `types/api.ts` (`OrderFilters.giftWrap`). Backend: spec 047 addendum.

## 9. Not in this batch
SALE badge policy and empty-star handling (D4, listed in 046) · any homepage category carousels (waiting for products) · school-lists hero photo · photography standard (D8) · everything in 046.

## 10. Test plan (summary — full file written after the last phase)
- Automated: `tsc`, `vitest` (baseline 224 pass / 11 pre-existing failures), `npm run build`; backend unit tests for order numbers (sequence, backfill order, track lookup variants, rate limit, uniform error) and gift wrap (fee applied by server, wrappable flag, totals).
- Page sweep (same script as the audit, 3 widths): titles unique, one `<main>`, named controls, no heading skips, no overflow, tap targets ≥ 32 px, `/products` two columns at 320–639 px.
- Manual: guest order → email link tracks → short number + email tracks → wrong email gives the generic message; gift-wrap order shows in admin; admin has no storefront header/footer/WhatsApp.

## 11. Open questions
All answered by the owner on 2026-10-11 (order-number style and letters, gift-wrap basis/availability/extras/free-delivery/refunds, mobile card style, admin "View store" link and the moderator role).

Remaining small items, handled without further input unless you object:
1. **[Phase 2 follow-up]** Product-page colour/size selector groups get proper group labels (no visible change).
2. **[Phase 6]** ~~The exact moderator permissions~~ — built as proposed in §8.1; the owner can still move any item between the two groups (see §8.5). *Please confirm or adjust.*
