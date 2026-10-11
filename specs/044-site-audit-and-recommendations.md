# 044 — Site audit & upgrade recommendations (frontend)

**Status:** Audit done 2026-10-11 — **findings only, no application code changed** · **Branch:** `043-homepage-upgrade` (audited at commit `9e80b97`)
**Evidence:** [044-assets/](./044-assets/) — screenshots + `audit-metrics.json` (every page, every width)
**Progress:** [044-Progress.md](./044-Progress.md)

## How it was done
- Local dev servers only (frontend + backend on the **dev database**); never the live site. The dev admin account was used for the pages that need a login; its password is not stored anywhere in the repo.
- **34 pages × 3 widths (1440 / 768 / 375) = 105 page loads**, each scrolled to trigger lazy loading, then measured: horizontal overflow, headings, `<main>` landmark, page title/description, images without alt, controls without an accessible name, tap targets < 32 px, text < 12 px, console errors, failed requests; plus a full-page screenshot.
- **Flows driven by hand-written script:** search, add to cart, cart, guest checkout (mobile), mobile menu, mobile filters, quick view.
- **Pages covered:** `/`, `/products` (+ category and collection views), a product page, `/about`, `/cart`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/track-order`, `/privacy-policy`, `/terms-and-conditions`, `/faq`, `/shipping-and-returns`, `/bulk-order` (404 while the flag is off), a 404; signed in: `/user` + 4 tabs, an order page, `/admin/dashboard`, `/products`, `/products/new`, product edit, `/categories`, `/orders`, `/payment-verification`, `/promo-codes`, `/shipping-methods`, `/users`.

## Not covered / limits
- **Dev mode, not production:** speed was last measured on a production build (LCP 1.2 s mobile, CLS < 0.07) — not repeated.
- **Nothing was submitted:** no order placed, no admin edit/delete, no real payment. Checkout was only viewed (mobile); on desktop my script's click on "checkout" did not navigate (it matched another control), so desktop checkout was **not** viewed.
- **Signed-in customer views are thin:** the dev admin has no orders/addresses/wishlist, so those tabs were seen only as empty states. The order page was opened for someone else's order, so its "—" values may just be missing data.
- **Sandbox artefact, not a bug:** product names containing an emoji (e.g. "Water Magic Book …") show an empty box in these screenshots because the test machine has no emoji font. Real phones/PCs render them.
- **No competitor crawl.** The "best stationery site" ideas below come from general e-commerce practice, not from a live comparison.
- Colour-contrast and screen-reader behaviour were **not** measured.

---

## 1. What is already good (keep)
Calm navy/clay palette and Fraunces + DM Sans give a consistent, trustworthy look. No horizontal overflow on any page at any width. Every page has exactly one `<h1>` except the empty cart. The free-delivery progress bar in the cart, the instant search, quick view, the 404 page, the footer and the bulk/WhatsApp-first approach all work well. No console errors on any page.

## 2. Bugs and quick wins (fix first)

| # | Finding | Where | Why it matters | Effort |
|---|---|---|---|---|
| Q1 | **Delivery time contradicts itself.** Cart/checkout say "2–3 business days" (from the Standard shipping method); Terms §6.2, the new `/faq` and `/shipping-and-returns` say "2–5". The FAQ/shipping pages were written by me and should read the live shipping-method text. | cart, checkout, terms, faq, shipping | A customer-facing promise that differs by page | S |
| Q2 | **Order numbers are 25-character IDs** (`#cmuoxklji0002p6zpqjka76ee`) — in admin, emails and the Track-order form ("e.g. clxyz123abc"). Nobody can type or read that out over WhatsApp. Needs short numbers like `IBD-10482` (backend: a sequence column + display everywhere). | admin orders, track order, order pages, emails | Biggest day-to-day usability win for customers **and** the owner | M (backend + FE) |
| Q3 | **12+ pages carry the generic site title** (cart, login, register, forgot/reset/verify, track-order, every admin page) → identical browser tabs / bookmarks / search snippets. | client pages without `metadata` | SEO + usability | S |
| Q4 | **No `<main>` landmark on ~12 pages** (product page, about, cart, auth pages, track order, order status, 404). Layout wraps content in a `div#main-content`; only some pages add their own `<main>`. Put one `<main id="main-content">` in the layout, remove the per-page ones. | layout + pages | Screen-reader navigation, skip link | S |
| Q5 | **Controls without an accessible name:** sort dropdown, grid/list toggle, filter buttons, password show/hide buttons, several admin/settings inputs. | `/products`, `/login`, `/register`, `/user/settings`, admin forms | Accessibility | S |
| Q6 | **Floating WhatsApp button covers content** — desktop pill sits over text/product images (e.g. Terms paragraph, product photos); on phones it covers product titles. Make it a compact round icon on all sizes, hide it on checkout, keep clear of any sticky add-to-cart bar. | every page | Readability, a11y | S |
| Q7 | **Empty-review noise:** every card and the product page show empty stars, "(0)", "0.0 · 0 reviews", and the filter panel offers "4★ & up" while nothing has a rating. Hide ratings until a product has ≥ 1 review; hide the rating filter until some exist. | cards, PDP, filters | Looks unfinished; "no reviews" is negative proof | S |
| Q8 | **"SALE" on (almost) every product.** All catalogue items carry a discount, so the badge stops meaning anything and covers the photo. Use "% OFF" only (or SALE only on real campaigns). | cards, PDP | Credibility | S |
| Q9 | **Cart layout:** table headers don't line up with their columns; product name truncated ("Spiral Notebook 70g I…") with space to spare; the **Total row touches the "Proceed to Checkout" button**. | `/cart` | Polish on the most important page | S |
| Q10 | **Mobile product list is one giant card per row** — 9 products = 5,500 px of scrolling. Two columns of compact cards is the norm and shows 2–3× more per screen. | `/products` mobile | Browsing speed, conversion | S–M |
| Q11 | **Product page on mobile:** tab row is clipped ("REV…" cut off), breadcrumb wraps to two lines, and there's no sticky Add-to-cart (the button is far below the fold after the long photo). | PDP mobile | Conversion | S–M |
| Q12 | **Tap targets under 32 px:** breadcrumb links (16 px high), auth-page links, order "Copy" button, admin Edit/Delete (16 px). | many | Mobile usability | S |
| Q13 | **Heading levels skip** (h1 → h3) on `/products` and all account tabs; **cart has no `<h1>` when empty**. | listed pages | Accessibility | S |
| Q14 | **Dev-only data in navigation:** the "Test Notebooks" category (0 products) heads the category bar, filter list, mobile filters. Hide empty categories in navigation/filters and delete the test one before launch. | header, filters | Launch hygiene | S |
| Q15 | **Terms/Privacy use a different layout** (content starts at 112 px, other pages at 144 px, different header style, long unbroken text). | legal pages | Consistency | S |
| Q16 | **Unverified trust claims on the product page:** "FREE PACKAGING", "EASY RETURNS". Replace with confirmed facts: "Cash on delivery", "3-day returns", "Free delivery over Rs. 1,200". | PDP | Honesty (see spec 043 rule: only true claims) | S |
| Q17 | Price formatting differs: cards "Rs. 950", quick view "Rs. 950.00 / Rs. 1500.00". | quick view | Consistency | S |
| Q18 | **Manifest icons are `purpose: maskable` only** — add a normal ("any") icon or the install icon may be cropped. | `app/manifest.ts` | PWA polish | S |

## 3. Page-by-page upgrade opportunities

### Homepage
Section order and speed are good. Next: seasonal "Back to school" block once School Supplies has stock (decision: category carousels wait until products are loaded); a "Recently viewed" row for returning visitors; real shop/staff photos replacing the placeholders; school-lists hero photo (open item).

### Product listing (`/products`)
- **Real category pages** (`/category/office-supplies`) with their own title, `<h1>`, intro text and sub-category chips instead of `?category=Office Supplies` (the tab title today reads "office supplies - Stationery Products"). Biggest SEO gain for a catalogue site.
- 2-column mobile grid (Q10); sticky filter/sort bar on mobile; skeleton loaders; a visible page-size / "Load more" strategy.
- Cards: remove SALE (Q8) and empty stars (Q7); product photos vary wildly (baked-in supplier banners, many background colours) — a **consistent white-background square photo** standard would lift the whole shop more than any code change.

### Product page
Sticky mobile Add-to-cart (Q11) · delivery line ("Delivered in Karachi in 2–3 days · free over Rs. 1,200") · "Ask about this product on WhatsApp" pre-filled with the product name · "Need 50+? Get a bulk price" link to the quote flow · related products ("More in Office Supplies") — the page currently ends at the tabs · turn the pasted description text into bullet points (it contains a "Features:" run-on) · share via WhatsApp · stock urgency only when real ("Only 3 left").

### Search
Good instant results. Add a "See all results for 'pen'" link, keyboard up/down, highlighted match, popular searches / categories when empty, and rank name-prefix matches first (searching "pen" currently surfaces "Spending Bag" and a stapler).

### Cart
Mini-cart drawer after add-to-cart instead of a toast · "You might also need" row · "Order this cart on WhatsApp" for customers who prefer it · fix Q9 · estimated delivery date.

### Checkout
Field order: today Postal code comes before Street address and City — use Name, Phone, Email, Address, Area/City, Postal code · phone input hint and validation for `03xx` · Karachi area/neighbourhood picker (you deliver only in Karachi) · hide the category bar, announcement bar and footer links on checkout/login/register (focus pages) · desktop checkout was not viewed (see limits).

### Login / register / forgot / verify
Clean. Use the logo instead of the "IBD" text, add password show/hide labels (Q5), and drop the category bar on these pages.

### Track order
Mostly empty page: add "Where do I find my order number?" help, a WhatsApp help link, and a status timeline on the result. Needs Q2.

### Account (`/user…`)
Overview repeats the profile twice (header and card); Addresses and Settings share the same gear icon; four zero-stat cards for new users → replace with a helpful empty state ("Place your first order" / "Re-order"). Orders: order detail with a timeline and a one-tap "Order again". Phone shown unformatted (`92330001122`).

### Admin
- **Give admin its own shell.** It currently sits inside the storefront chrome (announcement bar, customer header, category bar, footer, WhatsApp button) — confusing and wastes the top 220 px.
- **Dashboard:** rainbow stat cards fight the calm palette; replace with a "Needs attention" list (orders to confirm, receipts to verify, low stock), recent orders, a 7/30-day revenue line. On mobile show stats 2-per-row (today 8 stacked cards).
- **Orders:** human order numbers (Q2), "1 items" → "1 item", quick status change, date filter, export.
- **Products:** wrapped "In Stock" pills, 16 px Edit/Delete links (Q12), no bulk actions, no "missing photo" flag, inline stock edit.
- Tables should become cards on phones.

### Global chrome
Mobile menu drawer is almost empty — add Shop-by-category (accordion), Wishlist, WhatsApp/phone and the account links · category bar: hide empty categories (Q14) · consider a sticky slim header on scroll · "Back to top" on long pages.

## 4. What a best-in-class stationery shop adds (suggestions)
These are general e-commerce ideas adapted to Karachi/Pakistan, not a competitor study.
1. **School-list shopping** — pick school + class → a ready bundle that adds the whole list to the cart (your WhatsApp school-list service, productised). Highest-value idea for this business.
2. **Bundles & kits** — "Back-to-school kit", "Office starter pack", exam-season kits, gift hampers; shown on product pages as "Frequently bought together".
3. **Shop by brand** (Dux, Casio, Shenghan, Dollar…) and **shop by price** landing pages.
4. **Bulk price breaks** shown on the product ("12+ : Rs. x") with the quote CTA — turns the bulk band into real selling.
5. **Same-day / next-day cut-off message** for Karachi ("Order before 4 pm for tomorrow").
6. **WhatsApp everywhere done well:** order confirmations and status updates by WhatsApp (not only email), "reorder last order" by message.
7. **Urdu/English toggle** for names and navigation — a large share of local shoppers read Urdu first.
8. **Reviews with photos** once real reviews exist (replace the temporary Google screenshots), and review request after delivery.
9. **Seasonal landing pages** (Back to school, exams, Ramadan stationery, office restock) — also strong for search traffic.
10. **Content that ranks:** short buying guides ("How to choose a notebook: ruled vs plain, GSM"), category intro copy, FAQ per category.
11. **Loyalty/discount codes** for schools and offices (the promo-code system already exists).
12. **Local SEO:** Google Business profile link, opening hours/schema (exists), "stationery shop in Landhi/Karachi" category pages.

## 5. Suggested order of work
1. **Week 1 — correctness & polish (all S):** Q1, Q3, Q4, Q5, Q6, Q7, Q8, Q9, Q13, Q14, Q16, Q17, Q18.
2. **Week 2 — conversion on mobile:** Q10, Q11, Q12, product page additions (delivery line, WhatsApp ask, related products), cart recommendations, checkout field order.
3. **Week 3 — foundations:** Q2 (human order numbers, backend + admin + Track order), category landing pages (SEO), admin shell + dashboard.
4. **Later (needs content/stock):** school-list shopping, bundles, brand pages, category carousels on the homepage, Urdu toggle.

## 6. Open questions
1. Start with the Week-1 list? (All small and low-risk; I'd do them as one reviewed batch.)
2. Q2 needs a **backend migration** (order number sequence) — OK to plan it as a separate backend spec?
3. Delivery time (Q1): which is true — **2–3 business days** (shipping method) or **2–5** (Terms)? I'll make every page match your answer.
4. Are "Free packaging" and "Easy returns" (PDP) real? If yes I'll keep them with exact wording; otherwise replace (Q16).
