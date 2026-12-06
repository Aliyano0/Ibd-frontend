# 058 — Test cases (storefront): shared code instead of repeated code

Spec: [058-shared-code-refactor.md](./058-shared-code-refactor.md) · Progress: [058-Progress.md](./058-Progress.md)

Method for every step (spec §2, §5): screenshots of every affected page before and after at 375, 768 and 1440 px,
compared pixel by pixel (full page, animations off, `pixelmatch` threshold 0, after proving that two runs of the
unchanged code give identical images); the page facts (headings, links, overflow); the script weight of the route;
then typecheck, lint with 0 warnings, all unit tests and a production build. Servers: local backend on `ibd_local`
(jobs off), storefront production build on port 3100, Sentry blocked in the browser.

## F4 — Legal pages (2026-12-07)

| # | Case | Expected | Result |
|---|---|---|---|
| F4-1 | Two screenshot runs of the unchanged build, both pages at 375, 768, 1440 | identical, so a later difference is real | ✅ 6 of 6 identical |
| F4-2 | After the change: the same 6 screenshots against the first run | identical | ✅ 6 of 6 identical (375 × 14,603 and 19,776; 768 × 9,493 and 12,520; 1440 × 8,647 and 11,304) |
| F4-3 | Page facts before and after: `h1`, number of `h2` and `h3`, contents links, section ids, text length, sideways overflow | same | ✅ privacy 15 / 25 / 11 / 11, terms 18 / 48 / 14 / 14; text lengths equal; no overflow at any width |
| F4-4 | Click a contents link at 1440 px | the hash changes to the section and it scrolls into view | ✅ "3. How We Use Your Information" → `#how-we-use`; "7. Returns and Refunds" → `#returns` |
| F4-5 | Footer links | Privacy: "Return to Home" (large touch area) and "View Terms & Conditions" to `/terms-and-conditions`; Terms: "Return to Home" only | ✅ |
| F4-6 | First-load script weight of both routes | not larger | ✅ 1,040,377 bytes before and after. The page HTML is 108 bytes (privacy) and 157 bytes (terms) larger, about 0.1 %: list keys in the server payload, not browser code |
| F4-7 | `tests/components/legal/LegalPage.test.tsx` (7 cases): title and dates, contents links to section ids, sections and contact rows, footer link classes, the `footerGap` spacing, and both real pages (11 and 14 contents entries, every one leads to an existing section) | pass | ✅ |
| F4-8 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 92 files, 1,020 tests |

Console on both pages (3 errors each) is local-only noise: the Vercel speed-insights script answers 404 here, and the
Sentry request is blocked by the test on purpose. The same three appear before the change.
Not checked: the pages on a real phone, and the deployed site.

## F7 — Admin category trees (2026-12-07)

Page: `/admin/categories`, signed in as the local test admin, both views ("Edit" is the inline tree, "Reorder" the drag
tree), at 375, 768 and 1440 px. Four states per view and width: collapsed, everything expanded (8 parents, 48
categories), a rename started, and after Escape.

| # | Case | Expected | Result |
|---|---|---|---|
| F7-1 | Two runs of the unchanged build: 24 screenshots and the page facts | identical | ✅ 24 of 24, facts equal |
| F7-2 | After the change: the same 24 screenshots against the first run | identical | ✅ 24 of 24 identical |
| F7-3 | Facts before and after: expand buttons (8), categories shown (48), sideways overflow | same; no overflow | ✅ |
| F7-4 | Start a rename (both views, all widths) | the input holds the name, has focus, and the whole name is selected (0 to 19 for "Writing Instruments"); Save enabled | ✅ same before and after |
| F7-5 | Blank the name, then Escape | Save disabled while blank; Escape closes the editor | ✅ same before and after |
| F7-6 | `tests/components/admin/CategoryTrees.test.tsx`, 13 cases for each tree plus 2 on what differs: open and close, expand only for parents, item counts and the Inactive badge, rename focus and selection, Enter and the check button save the trimmed name, blank refused, Escape and the cross cancel, a failed save keeps the editor open with the typed text, no second save while one runs, delete of its own row, row buttons hidden while renaming, loading and empty states, drag handles only in the reorder tree, photo button only in the inline tree | pass **on the old code first**, then on the new | ✅ 26 of 26 on both |
| F7-7 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 93 files, 1,046 tests |

The browser run changed no data: it opened the rename field and cancelled it. Saving a rename and dragging a category
are covered by the unit tests only (the drag itself is not exercised in a browser). First-load JavaScript of the admin
route was not measured (behind the sign-in); the step removes code and adds no dependency.

## F8 — Admin deal forms (2026-12-07)

Page: `/admin/deals`, signed in as the local test admin, at 375, 768 and 1440 px. For a campaign to choose, one
test campaign ("F8 Test Campaign", 1 Jan to 1 Feb 2027) was inserted into the local database and deleted afterwards.
Per width: the list of every tab; the empty "New …" dialog of every tab; the same dialog with the campaign chosen
(dates filled in, hints changed); the saved quantity deal, spend and save deal and kit opened, previewed, then changed
so the preview is out of date; a new sale previewed (one category) and changed. 25 images per width, 75 in all.
Previews only read; nothing was saved.

| # | Case | Expected | Result |
|---|---|---|---|
| F8-1 | Two runs of the unchanged build: 75 images and the page facts | identical | ✅ with one exception in the first runs: `kit-preview` and `kit-stale` at 1440 px differed by 1 pixel between two unchanged runs (noise); in the final comparison they were identical too |
| F8-2 | After the change: the 75 images against the baseline | identical | ✅ 75 of 75 identical |
| F8-3 | Facts before and after: dates filled in by the campaign (`2027-01-01T05:00` to `2027-02-01T05:00`), every field label, the buttons of each dialog, the preview texts (sale: 6 products; quantity deal: 1 product in 2 tiers; spend and save: 3 rows; kit: parts and kit price), the out-of-date note, the "Preview again" button, campaign dates | same | ✅ identical for all 3 widths |
| F8-4 | `tests/components/admin/DealForms.test.tsx`, 11 cases on the sale form: the labels and hints on its own and with a campaign, the campaign list with "(off)", a saved sale keeps its own inactive campaign, a campaign fills empty dates and never overwrites typed ones, going back to "No campaign" makes the end required again, the action row (Cancel, Preview, Create waiting for a preview, an unchanged saved sale needs none, a changed price rule asks for one, "Preview again", the out-of-date note) | pass **on the old code first**, then on the new | ✅ 11 of 11 on both |
| F8-5 | The same file, 3 cases on `DealDateRange`, `PreviewFrame`, `StalePreviewNote` | pass on the new code | ✅ (they cannot exist on the old code) |
| F8-6 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 94 files, 1,060 tests |

Not checked: saving a deal, dragging, or the deals on the storefront (nothing there changed). First-load JavaScript of
the admin route was not measured (behind the sign-in).

## F6 — Admin product create and edit forms (2026-12-07)

Pages: `/admin/products/new` and the edit page of the local product "Osaka Tape" (it already carries two badges and
three options), signed in as the local test admin, at 375, 768 and 1440 px. Per page and width: the form as opened,
after picking badges (Limited, Hot, then Sale, which must be refused), and after dropping two again. 18 images.
Product images from the CDN were replaced by a fixed grey pixel so the images do not depend on the network. Nothing
was saved.

| # | Case | Expected | Result |
|---|---|---|---|
| F6-1 | Two runs of the unchanged build: 18 images and the page facts | identical | ✅ |
| F6-2 | After the change: the 18 images against the baseline | identical | ✅ 18 of 18 identical |
| F6-3 | Facts before and after: the badge counter text, which badge buttons are disabled at each step, the checkboxes and their state, the "In stock" switch (create page), the name, sideways overflow | same | ✅ create page: none → "2 badges selected (maximum reached)" with Sale and New disabled → none; edit page starts with its two saved badges and the same results |
| F6-4 | `tests/unit/admin-product-form.test.ts` (10 new cases): `toggleBadge` picks, drops, refuses a third and hands back the same list; it gives the same answer as the rule the pages carried inline for every list of up to two badges and every badge; `toggleItem` adds, removes and keeps order; `productFlagsPayload` names the seven flags as the API does, sends exactly those seven, and keeps `locallyManufactured` (spec 059 F-01) | pass | ✅ |
| F6-5 | `tests/components/admin/BadgePicker.test.tsx` (5 cases): the four buttons and no counter at first, the value sent on a press, "1 badge selected" then "2 badges selected (maximum reached)" with the others disabled, dropping one frees them, colours | pass | ✅ |
| F6-6 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 95 files, 1,075 tests |

Not checked: saving a product from either page (the save request is built by the same fields as before, covered by the
`productFlagsPayload` cases, but no product was created or changed in the browser), and the category checkboxes beyond
their state in the screenshots.

**Noticed, then fixed on its own (2026-12-07).** On the edit page at 375 px the option cards of the variants list were
cramped: the Edit and Delete buttons crowded the option name and the "Active" badge, and "SKU:" ran into "Price:".
This was in `components/admin/VariantManagement.tsx` and was the same before F6, so it is a separate fix, not part of
the refactor. Fix: below 640 px the text sits above the buttons (side by side from 640 px, as before), the name row and
the buttons may wrap, a long name or SKU breaks instead of pushing, and the buttons are 36 px tall on phones.
Measured in the browser on the three cards of "Osaka Tape" (any two texts or buttons overlapping; anything outside the
card; sideways scroll): 320 px 7 overlaps and 2 outside before, 0 and 0 after; 375 px 5 before, 0 after; 414 px 1
before, 0 after; 768 and 1440 px 0 before and after, with the buttons at their old height. No sideways scroll at any
width.

## End-to-end pass (2026-12-07, after F8, F6 and the variant-card fix)

Local app only: storefront (production build) on port 3100, backend on port 5000 against the local database
(`ibd_local`, background jobs off, mail keys empty). One scripted run drives a headless browser through 77 flows; the
script lives in the session scratchpad, not in the repository.

| Area | Flows | Result |
|---|---|---|
| Public pages at 375 and 1440 px | `/`, `/products`, `/about`, `/faq`, `/shipping-and-returns`, `/privacy-policy`, `/terms-and-conditions`, `/track-order`, `/bulk-order`, `/kits`, `/cart`, `/login`, `/register`, `/forgot-password`: status, an `h1`, no sideways scroll, no page errors, no failed requests | ✅ 28 of 28 (`/bulk-order` is a 404 on purpose while the quote-form switch is off) |
| Guest shopping at 375 px | product list opens a product; quantity + and Add to Cart shows the toast; a colour option (Osaka Tape, White) reaches the cart as that option; cart quantity changes the total; empty address is refused; address, payment (cash on delivery), review, Place Order; the order number is on the confirmation; the cart is empty afterwards; track-order finds the order by email and number | ✅ |
| Guards | a guest is sent to login from `/user`, `/user/orders`, `/admin`, `/admin/products`; a customer cannot open `/admin` | ✅ |
| Customer pages at 375 px | `/user`, orders, addresses, settings, wishlist; add to wishlist from a product page, see it listed, remove it | ✅ |
| Admin at 375 and 1440 px | dashboard, products, new product, categories, brands, deals, orders, payment verification, promo codes, reviews, shipping methods, users, features: load, an `h1`, no sideways scroll | ✅ 26 of 26 |
| Admin order handling | find an order by its short number, open it, set it to Cancelled with Update Status; the status in the database is `CANCELLED` and the stock came back (notebook 88 → 88, White tape 93 → 93 after the test orders) | ✅ for 5 test orders |

Found and fixed during the pass:
- **Order panel clipped on phones** (`app/admin/orders/page.tsx`): the long order ID had no way to wrap and pushed the
  "Copy ID" button out of its box, so the expanded order was 388 px wide inside a 349 px container at 375 px (294 px at
  320 px). The ID now wraps and the button keeps its size. Measured after: nothing off screen and nothing clipped at
  320, 375, 414 and 768 px.

Not an app problem: after about 15 logins in an hour the local backend answers "Too many token refreshes" for 15
minutes (its own limit); restarting the local backend resets it.

Not covered: bank transfer and online payment, Google sign-in, sign-up (it sends mail), password reset, reviews by link,
and anything that needs real mail or payment. Five cancelled test orders for `e2e@example.test` remain in the local
database.

## F1 — Product cards (2026-12-07)

Two kinds of proof. **Markup:** `tests/components/product/ProductCards.test.tsx` renders the grid, list, carousel and
fluid-carousel cards for six products (plain, marked down, on sale with three categories and three badges, sold out
without image or category, options with different prices, options on sale) at two positions, and pins the HTML. The
36 snapshots were written from the **old** code and the new code matches every one. **Pages:** the home page, `/products`
as grid (with the first card hovered) and as list, and the product page, at 375, 768 and 1440 px (the list view does not
exist below 640 px), images from the CDN replaced by a fixed pixel.

| # | Case | Expected | Result |
|---|---|---|---|
| F1-1 | Two runs of the unchanged build | the same | ⚠️ not pixel-exact: the "Add to Cart" text of the first card differs by 45–1,100 px of anti-aliasing between two identical runs (crop checked by eye). Rule used: colour tolerance 0.2 and at most 120 px per image; a test change (a 2 px shift of one strip plus a faint colour change of one block) came out at 604 px, so a real change is caught |
| F1-2 | 36 HTML snapshots, old code against new | identical | ✅ 36 of 36 (one text node was split differently at first: the closing bracket of the review count; fixed so the DOM is identical) |
| F1-3 | 15 page images against the baseline | identical or within the rule | ✅ 8 identical, 7 with 3–80 px of the same text noise |
| F1-4 | Page facts: card counts (home 8, grid 9, list 9), card texts, hrefs, hover buttons (Quick view, wishlist, Add to Cart), sideways scroll | same | ✅ identical at all 3 widths |
| F1-5 | 24 statements in the same test file on what the cards show: the sale prices, the percentage, the end day, two badges at most, categories and "+2", "Uncategorized", the out-of-stock overlay, "From" for options, the placeholder image, the link, the review count | pass for all three cards | ✅ |
| F1-6 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 96 files, 1,135 tests |

Not checked in the browser: the cards on the campaign page (covered by the markup snapshots, and the page itself has no
campaign locally), related products on a product page (the local product has none), and a card of a product that is on
sale or out of stock on a real page (none such locally; the snapshots cover both).

## F2 — Auth pages (2026-12-07)

Pages: `/login`, `/register`, `/forgot-password`, `/reset-password?token=abc` and `/reset-password` (no token), at 375, 768
and 1440 px; per page and width the page as opened, after the password boxes were shown and "Abc12" typed (strength
list), and after an empty submit (the client checks only; nothing is sent). 42 images. Alongside the pixels, the page
facts: heading, every button with its accessible name and `aria-pressed`, every input with its id, type,
autocomplete and placeholder, the order of 16 presses of Tab, the error texts, sideways scroll.
**Markup:** `tests/components/auth/AuthPages.test.tsx` pins the HTML of the four pages in 25 states (opened, password
shown, empty submit, server refusal, "verify your email", Google cancelled, session ended, password changed, weak and
strong password, both boxes shown, "Check Your Email", reset link sent, invalid link, mismatch, "Password Updated").
The snapshots were written from the **old** code.

| # | Case | Expected | Result |
|---|---|---|---|
| F2-1 | Two runs of the unchanged build: 42 images and the facts | identical | ✅ exactly identical |
| F2-2 | 25 HTML snapshots, old code against new | identical | ✅ 25 of 25 |
| F2-3 | 42 images, before against after | identical | ✅ 42 of 42, no tolerance needed |
| F2-4 | Facts before and after: tab order, accessible names, input attributes, error texts | same | ✅ identical at 3 widths |
| F2-5 | `tests/components/auth/AuthParts.test.tsx` (18 cases): the password rules and their count, field styles, the frame with and without a subtitle, `FormError` empty and filled, `PasswordField` (hidden first, passes what is typed, the button toggles and names what it shows, keyboard use, error and red border, the fade only when asked), `PasswordStrength` (bar colours by strength, rule list) | pass | ✅ |
| F2-6 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ |

Not checked: a real sign-in, sign-up or reset (they need a live mail or the rate-limited login), the verify-email page
(it has its own frame and was not part of this step), and a screen reader (names were checked from the page, not heard).

## F5 — Order details, customer and admin (2026-12-07)

What was moved: the "copy for two seconds" behaviour into `hooks/useCopyToClipboard.ts`, used at six places, and the
customer's order status words and colours into `customerStatusBadge` in `lib/orderStatus.ts`.

| # | Case | Expected | Result |
|---|---|---|---|
| F5-1 | In the browser, before and after: the customer's order, **Copy ID**: the button says "Copied!", the clipboard holds the order ID shown, after 2.3 s it says "Copy ID" again, no toast | same | ✅ identical |
| F5-2 | The same for the admin's order (`/admin/orders`, View Details) | same | ✅ identical |
| F5-3 | With no clipboard (the page's clipboard removed): customer and admin each show the toast "Could not copy the order ID" and the button stays "Copy ID" | same | ✅ identical |
| F5-4 | The pending-payment page (`/orders/…/pending`): "Copy" → "Copied!" → "Copy", clipboard holds the order number | same | ✅ identical |
| F5-5 | The customer's order list at 375 px, before and after | identical | ✅ pixel-identical; badges read Shipped and Confirmed as before |
| F5-6 | `tests/unit/use-copy-to-clipboard.test.tsx` (12 cases): copies and says Copied for exactly 2 s; onSuccess and onError; no clipboard or a refusal is an error and not "Copied"; silent use; a second copy restarts the 2 s; the hidden text box when asked and only when there is no clipboard; no state change after the button is gone; `reset`; a custom wait | pass | ✅ |
| F5-7 | `tests/unit/order-status-badge.test.ts` (5 cases): `customerStatusBadge` gives the same words and colours as the account page's own copy of the lists, for every status and every payment method including an unknown status; the bank-transfer pending case | pass | ✅ the reference is the old code written into the test |
| F5-8 | Existing tests that touch these buttons: `admin-order-actions` (copy without a clipboard), `ShipmentDetails` | still pass | ✅ |
| F5-9 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 100 files, 1,193 tests |

Not checked in the browser: the bank details at checkout (the copy buttons did not show in a guest checkout with Bank
Transfer chosen, so that site and the manual-order page rely on the hook tests and the type check), and the courier
tracking copy (covered by its existing test, which passes unchanged).

## F3 — Product page and quick view (2026-12-07)

The riskiest step: the chosen option decides the price and the cart line. Proof in four layers.

1. **Behaviour pinned before the change** (`tests/components/product/VariantSelection.test.tsx`, 31 cases, written against the old
   code, and the existing `LivePickers` tests): the starting option for the product page and the quick view (saved choice, default,
   first with stock, first active, never inactive, a saved choice that is not JSON or matches nothing), remembering the
   choice, attributes sent as a JSON string, other attributes (material) as choices, what the cart line carries (option, label of every attribute,
   price; the name when there are no attributes), the quantity (page: back to 1; quick view: kept), no options, and 3 HTML snapshots.
2. **The same tests against the new code:** all pass, the 3 snapshots unchanged.
3. **Browser, before and after** (`/product/osaka-tape` and its quick view from the list, at 375, 768 and 1440 px): initial, after White, after a
   reload (the saved choice Black comes back), the quick view. 15 images and the facts (pressed options, disabled options, SKU, prices, quantity,
   the saved preference).
4. **The whole end-to-end suite** (73 flows) after the change, including a guest order of an option product through checkout, and the admin cancelling it.

| # | Case | Expected | Result |
|---|---|---|---|
| F3-1 | Two runs of the unchanged build: 15 images and the facts | same | ✅ facts identical; images within the anti-aliasing rule |
| F3-2 | Behaviour tests (31) and snapshots (3), old code then new | identical | ✅ 31 of 31 on both, snapshots unchanged (the quick view quantity case was changed afterwards by the owner decision below) |
| F3-3 | 15 images and the facts, before against after | same | ✅ identical (10 exactly, 5 within the rule); Black remembered after reload, the quick view starts on Black and moves to White |
| F3-4 | Existing tests of the pickers, the options on the cart button, the quick view | pass | ✅ |
| F3-5 | `tests/unit/variant-selection.test.tsx` (25 cases): `parseVariantAttributes` (object, JSON, nothing, rubbish, `"null"`); the cart line's words for nine kinds of option against the product page's old code; `chosenVariantProps` (nothing chosen, price as a number, stock of 0); `optionRequired`; the hook (what can be chosen, the start, picking a value and saving it, a combination that does not exist, the values to grey out, no options, options changing) | pass | ✅ |
| F3-6 | End-to-end: Osaka Tape White added, checkout by cash on delivery, the order holds "Osaka Tape - White" at Rs. 520, the admin cancels it, the White stock goes back from 92 to 93 | as before | ✅ 73 flows, 71 pass, 2 expected 404s for `/bulk-order` |
| F3-7 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 102 files, 1,249 tests |

Not checked: a product with a size and a colour together in the browser (the local data has colours only; the unit tests have both), a product whose
options have their own photos, and Quick View from the home page cards (the same component, opened from the list).

**Owner decision 2026-12-07: the quantity goes back to 1 when the option changes, on both screens.** Before, the product page reset it and the
quick view kept it, so a quantity of 3 carried to an option with 2 in stock was refused by Add to Cart. The reset now lives in
`useVariantSelection` (the hook owns the quantity). This is the one deliberate change in behaviour of this step, and it is
pinned by `VariantSelection.test.tsx` ("goes back to 1" for both screens, and "is kept while the choice does not change") and by the hook test.
In the browser (375 and 1440 px): quick view 1 → 3 → pick another colour → 1 → 2; product page 1 → 3 → pick another colour → 1;
the 15 screenshots and facts are unchanged.

## Customer order ID shows the short number (2026-12-07, reported by the owner)

The expanded order under account → Orders showed the long internal ID ("cmxcfr3dy000e…") in its Order ID card, and Copy ID copied
it, while the list above it showed the short number ("IBD-HE280") that appears in the email and on the track-order page.
The card now shows and copies `humanOrderNumber(order)` (the short number), falling back to the long reference and then to the
internal ID only for an order with no short number. The admin's order card is unchanged: it still shows and copies the internal ID
(the admin list header already shows the short number).

| # | Case | Expected | Result |
|---|---|---|---|
| ID-1 | `tests/components/account/OrderDetailsTab.test.tsx` (4 cases): the card shows the short number and not the internal ID; Copy ID copies the short number and then says "Copied!"; the fallbacks; the error toast without a clipboard | pass; fail on the old code | ✅ 4 pass; 3 of them fail on the old code |
| ID-2 | Browser, signed in as the customer, at 375 and 1440 px: the list shows IBD-BM118, the card shows IBD-BM118, the clipboard holds IBD-BM118 | all the same | ✅ |
| ID-3 | Other copy buttons (admin order, pending page, no-clipboard toasts) | as before | ✅ |

