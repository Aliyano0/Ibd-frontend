# 054 — Timed discounts and campaigns (storefront and admin): test cases

Spec: [054-timed-discounts-and-campaigns.md](./054-timed-discounts-and-campaigns.md)
Backend: `ibd-backend/specs/057-timed-discounts-and-campaigns-TEST-CASES.md`
Phases covered: **FE 1** (dashboard at `/admin/deals`), **FE 2** (sale display and freshness), **FE 3**, **FE 4a**, **FE 4b** (cart and checkout read the quote, below), **FE 4c**, **FE 5a** (admin kits), **FE 5b** (kit shopping), **FE 5c** (campaign page kits, sitemap, manual orders), **FE 6** (whole-feature browser checks, below)
Last updated: 2026-12-03 (FE 6)

## Automated

| File                                    | What it covers                                                                                                                                                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit/deals-helpers.test.ts`      | Pakistan-time entry, display and round trip; `dealStatus` (start included, end excluded, off, archived, type switched off, campaign switch and window); labels; slugs; sale and campaign form checks. |
| `tests/unit/kits-helpers.test.ts` | FE 5a: `kitStatus` (no start and no end is live; kit switch, own switch, archive, optional start and end), part drafts to API items and back, parts summary, `validateKitForm` (name, address, price, 1 to 20 products, quantity, product twice, options fixed or chosen, options still loading, window and campaign), saving wording. |
| `tests/unit/cart-kits.test.ts` | FE 5b: kit line identity (choices order does not matter), the kit page's picks, option wording, the quote request and its keys, sign-in merge (larger quantity, sync flags, limit 10), the cart store's kit rules and migration. |
| `tests/unit/kit-display.test.ts` | FE 5b: buy state (stock, limit 10, unavailable, ended by the browser clock), list filtering, contents and end wording. |
| `tests/components/admin/ManualItemPickerRace.test.tsx` | FE 6: a quantity typed on one manual-order line while a second product's options are still loading is kept when the load finishes (fails without the fix). |
| `tests/components/CampaignKits.test.tsx` | FE 5c: kit cards with links, singular heading, section gone once the browser clock passes the campaign's end or the API says ended, a kit whose own end passed is dropped, nothing when none is left. |
| `tests/unit/manualOrderQuote.test.ts` | FE 5c: quote request (hand-priced lines and incomplete kits stay out, gift wrap only where the order sends it), totals (server goods, hand-priced lines, delivery on all goods, admin fee override, spend and save versus staff discount: bigger wins, tie to spend and save, cap at the goods), stand-in figures, the staff discount sent, kit validation (options, stock, only-kits order). |
| `tests/unit/kits-route.test.tsx` | FE 5b: `/kits/<slug>` refuses a malformed address with no call, 404 for an unknown kit, throws (never a cached 404) when the list fails, metadata; `/kits` list, empty state, builds empty when the backend is unreachable during the build. |
| `tests/components/KitDetail.test.tsx` | FE 5b: the kit page (price, saving, parts, picker, disabled until chosen, sold-out option, guest add, signed-in add through the account, refusal, stock counting the cart, out of stock, ended). |
| `tests/unit/checkout-order-kits.test.tsx` | FE 5b: a guest order sends its kits with choices; none for a signed-in order or a cart without kits. |
| `tests/unit/cache-invalidation.test.ts` | Sale and campaign writes, and the four deal switches, clear the `catalog` tag at once; other switches do not.                                                                                         |
| `tests/unit/adminAccess.test.ts`        | A moderator cannot open `/admin/deals`.                                                                                                                                                               |

Run: `npm test`, `npm run format:check`, `npm run lint:ci`, `npm run typecheck`, `npm run build`.

## Browser (production build, local backend on the Docker database, background jobs off)

Run at 375px and 1440px as a local admin account (`@example.test`, deleted afterwards). Script and screenshots live in the session scratchpad, not the repo.

| #   | Case                                         | Expected                                                                                                                                                |
| --- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Open `/admin/deals` with Timed sales off     | Heading "Deals"; amber banner "switched off in the shop" with a link to Features; empty states for Sales and Campaigns                                  |
| B2  | Features page                                | Lists Timed sales, Kits, Quantity deals, Spend and save                                                                                                 |
| B3  | New campaign: type a name                    | Page address fills in from the name (`e2e-back-to-school`)                                                                                              |
| B4  | Campaign with address `about`                | Refused with the server message "reserved storefront route"; the message scrolls into view on a phone                                                   |
| B5  | Campaign end before start                    | Caught in the form before any request                                                                                                                   |
| B6  | Create a campaign                            | "Campaign created." appears after the list has reloaded; card shows address, homepage-banner flag, Pakistan-time dates, status "Type switched off"      |
| B7  | New sale, empty form, Preview                | Asks for a name; Create is disabled before a preview                                                                                                    |
| B8  | Percent 95                                   | "between 1 and 90"                                                                                                                                      |
| B9  | Pick a campaign                              | Dates fill in from the campaign                                                                                                                         |
| B10 | Tick a category, search "pen", add a product | Chip appears; names load for chosen ids                                                                                                                 |
| B11 | Preview                                      | "changes the price of N products" with old price struck through, new price and saving (Rs. 200 → Rs. 160 at 20%); Create enabled                        |
| B12 | Change the value after a preview             | Create disabled, "changed the sale after this preview" shown; Preview again, then Create                                                                |
| B13 | Create                                       | Card shows "25% off", targets, "reaches N products", campaign name                                                                                      |
| B14 | Switch Timed sales on, reopen Deals          | Banner gone; sale and campaign read **Live**                                                                                                            |
| B15 | Edit                                         | Form prefilled; a rename saves with no preview                                                                                                          |
| B16 | Switch a sale off                            | Status "Off"; "Sale switched off."                                                                                                                      |
| B17 | Copy a sale                                  | Name "… (copy)"; the copy's edit form opens; the copy is Off and has no campaign                                                                        |
| B18 | Archive                                      | Confirmation first; the item leaves the list; "Show archived" brings it back with an "Archived" badge and no actions                                    |
| B19 | Copy a campaign                              | Proposes a free page address (`…-copy`)                                                                                                                 |
| B20 | Layout                                       | No sideways scroll at 375px or 1440px on the lists, forms and dialogs; touch targets 44px; modal is a full-height sheet on phones and a card from 640px |

Result 2026-12-02: all pass (39 checks at 375px, 38 at 1440px; the extra phone check is B4's scroll).
The only console messages were the Vercel speed-insights script, which does not exist off Vercel.

## FE 2: sale display and freshness (2026-12-02)

Automated, added in FE 2:

| File | What it covers |
|---|---|
| `tests/unit/sale-display.test.tsx` (22) | End moment counts as ended; unknown time trusts the page; "Ends 15 April" for a sale ending 12:00 am on 16 April, "Ends today" on the last day (Pakistan time, incl. one minute before the end and 11 pm the day before); `percentOff` rounding; sale beats an old markdown, markdown returns after the sale; options: "From" sale price; per-option sale on the product page and quick view; structured-data price; a rendered card shows price, struck regular price, 20% OFF and the end day, hides an ended sale from a cached card, and drops a sale that ends while the page is open |
| `tests/unit/revalidate-route.test.ts` (6) | Shared signature test vector (same value in the backend test); stale/future timestamp and wrong signature refused; signed call clears `catalog` at once; unsigned, wrong, old and malformed calls clear nothing (401); previous secret accepted only during rotation; no or too-short secret → 404 |
| `tests/unit/product-schema.test.tsx` | Unchanged output with no sale |

Browser (production build, local backend on the Docker database, only the deal scheduler running, no other jobs; fixtures were temporary sales named "E2E FE2 …", removed afterwards):

| # | Case | Result |
|---|---|---|
| S1 | Card with a 20% sale (375px, 768px, 1280px) | sale price, struck regular price, "20% OFF", "Ends 5 December"; no overflow |
| S2 | Product with options on sale | "From Rs. 2,000", struck "Rs. 2,500", 20% OFF, "Ends …"; button "Choose options" |
| S3 | Product page | sale price, struck regular, 20% OFF, "Ends …"; JSON-LD `price` is the sale price, no `priceValidUntil` |
| S4 | Quick view of an options product | the selected option shows its own sale price, struck regular price, 20% OFF, "Ends …" (after the backend fix; before it showed the plain price) |
| S5 | Sale ends while a page is open | the card goes back to the regular price within a minute without a reload |
| S6 | Server-rendered product page when the sale ends, **no manual call** | the backend's scheduler handled the boundary and called the storefront; JSON-LD price went from 1200 to 1500 |
| S7 | Signed route | unsigned 401, wrong signature 401, GET 405, the backend's own signed call 200 |
| S8 | Console | no page errors; the only console message is the Vercel speed-insights script |

Notes from the run:

- An old markdown (`originalPrice`) comes back once the sale is gone, as decided.
- The listing cards are drawn in the browser, not in the server's HTML, so "cached HTML" checks must use the product page.
- Local clock drift in WSL (wall clock ran 0.85 s ahead of the monotonic clock over 20 s) made the scheduler fire about 5 s late; the timer is monotonic and re-arms if it wakes early, so this is a local artefact.
- With `JOBS_ENABLED=false` the deal scheduler does not start, so nothing clears the backend's response cache at a boundary: to test the end of a sale run the scheduler, as above.

## FE 3: campaign page, banner, hero upload (2026-12-02, production build against the local backend and local Docker database)

Automated: `tests/unit/campaign-page.test.tsx` (rules and components), `tests/unit/campaign-route.test.tsx` (the route), `tests/unit/campaign-hero-upload.test.ts` (the upload action), `tests/unit/internal-signing.test.ts` (`/campaigns` on the service list). Backend: `campaign-sale-api.db.test.ts` CP1–CP8, `campaign-hero-upload.db.test.ts` H1–H4, `route-access.test.ts`.

| # | Case | Result |
|---|---|---|
| P1 | Live campaign page at 375, 768, 1440px | hero heading and intro, "Ends 7 December", "6 products on offer", cards with sale price, struck regular price, "25% OFF"; no sideways overflow |
| P2 | Campaign with a picture hero and a very long title | title wraps inside the hero at 375px, white text readable over the wash |
| P3 | Ended campaign | HTTP 200, "This offer has ended" in the hero and a notice with a "Shop all products" link, no cards; card has 16px side margins at 375px (a flaw found and fixed in this run) |
| P4 | Not started, unknown, wrongly cased (`/Back-To-School`), file-like (`/x.png`) | all 404 |
| P5 | 16 requests to unknown addresses | 0 calls to the backend (refused from the cached slug list) |
| P6 | Live campaign with no sales | page and hero show, "offers are being set up" with a shop link |
| P7 | "Show more" on a 31-product campaign | 24 first, then 31, button gone, no repeats |
| P8 | A card links to its product page | struck regular price shown there too |
| P9 | Homepage banner with two campaigns marked for it (ends 7 Dec and 1 Jan) | the one ending 7 December; 48px tall at every width; "· Ends 7 December" shown from 768px |
| P10 | Banner, pill and ended notice rules | unit tests: end moment itself is ended, unknown time is trusted, no end never ends, invalid colour ignored |
| P11 | Campaign created directly in the backend (not through the admin screen) | stays 404 on the cached storefront until an admin write or the signed call clears the tag, then 200 (as for products) |
| P12 | Admin: edit a campaign, save | the storefront's catalogue tag is cleared and the new campaign page appears at once |
| A1 | Admin form: choose a `.txt` file | "Choose a JPEG, PNG or WebP image." and nothing is sent |
| A2 | Admin form: choose a valid PNG | uploaded through the API to Cloudinary, address returned, preview shows (see "Note on Cloudinary" below) |
| A3 | Pasted address | preview shows, "Replace image" label; "Remove" clears it and the label returns to "Upload image" |
| A4 | Admin form at 375px | no sideways overflow; buttons 44px high |
| C1 | Console | no page errors; the only message is the Vercel speed-insights script (404 off Vercel, as before) |

**Note on Cloudinary.** The test backend was started with `CLOUDINARY_URL` blank, but this backend reads three other variables (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`), so test A2 uploaded a real 1×1 pixel PNG to the account (`ibd/campaigns/ta5znba6mwuxkfeyqitg`). It is unused and harmless, and needs deleting from the Cloudinary console. When testing uploads again, blank all three.

## FE 4a: admin screens for quantity deals and spend and save, product page tier table (2026-12-03, production build against the local backend and local Docker database)

Automated: `tests/unit/deals-basket-helpers.test.ts` (tier checks that mirror the API, labels, campaign window rule, `quantityDealViews`), `tests/unit/cache-invalidation.test.ts` (writes to `/admin/quantity-deals` and `/admin/spend-deals` clear the catalogue tag at once). Backend suites for the same routes are in spec 057 (BE 3a).

Browser script ran at 375px and 1440px, admin account `admin@example.com` (local test account), 31 checks each.

| # | Case | Result |
|---|---|---|
| Q1 | Deals page, both types switched off in Features | four tabs (Sales, Quantity, Spend and save, Campaigns) with counts; amber "… are switched off in the shop" banner on the Quantity and Spend tabs only, empty states with a hint |
| Q2 | Switch both on in Features, return | banners gone |
| Q3 | Quantity form: Preview on an empty form | first problem is the name; then "pick at least one category, brand or product" |
| Q4 | Second tier with a smaller discount than the first (6+: 5%, 3+: 10%) | refused in the form with "A higher tier must not give a smaller discount than a lower tier", nothing sent |
| Q5 | Preview of 3+: 10%, 6+: 20% on a Rs. 800 product | "3+: Rs. 720 · 6+: Rs. 640", prices from the API; "Create deal" enabled only after the preview |
| Q6 | Change a tier after the preview | "Create deal" locked again, "Preview again" shown, amber note |
| Q7 | Save (3+: 10%, 6+: 25%) | "Deal created.", listed with "3+: 10% off · 6+: 25% off · same product", status Live |
| S1 | Spend form: fixed deal | no cap box; choosing Percentage shows "Biggest saving"; back to fixed hides it again (and drops the value) |
| S2 | Spend preview (minimum 3,000, Rs. 200 off) | table at 3,000, 6,000 and 15,000 with the saving, best other deal and "Applies" |
| S3 | Save | listed as "Spend Rs. 3,000, save Rs. 200", Live |
| S4 | Switch off from the row | "Deal switched off.", badge Off |
| S5 | Copy | copy opens in the edit form, switched off, outside any campaign; listed as "(copy)" |
| P1 | Product page of the product in the deal | "Buy more and save" box: "3 or more Rs. 720 each", "6 or more Rs. 600 each" (25% of 800); no sideways overflow |
| L1 | Layout at 375px | no sideways overflow on the list, either form or the product page; tab strip wraps to a second row instead of clipping (a flaw found and fixed in this run); buttons 44px high |
| C1 | Console | no page errors; the only message is the Vercel speed-insights script (404 off Vercel, as before) |

Unit-tested only (not clicked in the browser): ended deals dropped from the product table even from cached data, a deal with no end never ends, option prices taken from the chosen option, discount shown until an option is chosen, a skipped (null) tier price stays null.

## FE 4b: cart and checkout read the quote (2026-12-03, production build against the local backend and local Docker database)

Data made for the run and removed afterwards: a quantity deal "Buy 3 save 10%" (3+ = 10%, 6+ = 20%) on one notebook, a spend and save deal "Rs. 300 off over Rs. 5,000", promo codes QA10 (10%), QA600 (Rs. 600), QA100 (Rs. 100); switches turned on and restored. Guest cart seeded in browser storage (3 notebooks at a stale stored price plus 2 hole punches at Rs. 1,500). Backend quote calls were counted from its log. Scripts and screenshots live in the session scratchpad. Hand-checked baseline: 3 x 855 + 2 x 1,500 = 5,565; QA10 = 10% of the full-price Rs. 3,000 = Rs. 300; free delivery at 4,500; total 5,265.

Automated: `tests/unit/basket-quote.test.ts` (request, key, totals view, labels, wording, hint guard, free-delivery bar), `tests/unit/cart-pricing-hook.test.tsx` (debounce, empty cart, stale answer, failure and Retry, rate limit, code answered at once, refused code dropped without a second call, beaten code kept, 20 s reuse, `refreshNow`, line matching by quantity, gone line vs missing size, waiting while told to), `tests/unit/cart-store-promo.test.ts` (code only, migration), `tests/integration/checkout-xpay-path.test.tsx` (quote total sent as `expectedTotal`, fresh quote stops a changed total, code sent only when applied, beaten code not sent, failed quote blocks Place order and Retry recovers), and the two order-payload tests on the new `submitOrder` signature. Two deliberate breakages (no stale-answer guard, no debounce) were caught by the hook tests.

| #   | Case                                                          | Expected                                                                                                                                              |
| --- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Open the cart with an old-format saved cart (stale price, saved code QA10) | Saved code becomes the code and is applied by the quote; the stale price is gone; notebook shows struck Rs. 950, Rs. 855, "Buy 3 save 10%", "you save Rs. 285" |
| Q2  | Cart summary                                                  | Subtotal Rs. 5,565 and "Includes Rs. 285 off with sale and quantity prices"; "Discount (QA10)" -Rs. 300; delivery Free; Total Rs. 5,265 (the server's) |
| Q3  | Next tier                                                     | "Add 3 more to pay Rs. 760 each"                                                                                                                      |
| Q4  | Spend and save hint while QA10 already saves Rs. 300          | Hidden (it would promise nothing extra); shows "Add Rs. 2,000 of full-price items to save Rs. 300" once the code is removed                           |
| Q5  | Load the cart                                                 | Exactly one quote call                                                                                                                                |
| Q6  | Three "+" taps within a quarter of a second                   | Exactly one more quote call, for the final quantity; 6 notebooks show the 20% price Rs. 760                                                           |
| Q7  | Apply a wrong code                                            | Refusal message in red; one call, no wait; the typed text stays; no second call after the code is dropped                                             |
| Q8  | Apply QA600                                                   | "QA600 — Rs. 600 off" through the quote                                                                                                               |
| Q9  | Signed-in shopper opens the cart                              | Same deal prices and total; one call answered 200 (token sent)                                                                                        |
| Q10 | Checkout, quote calls aborted                                 | Banner "Could not refresh prices", summary and header show regular prices (Rs. 5,850), Place order disabled with the reason beside it                |
| Q11 | Press Retry                                                   | Deal prices come back (Rs. 5,565); Place order enabled                                                                                                |
| Q12 | On the review step the deal is switched off, press Place order | One fresh quote; "Prices changed: your total is now Rs. 5,550" toast; order not placed; summary shows Rs. 5,550 with the spend and save line; header preview agrees |
| Q13 | Press Place order again                                       | Order placed (local database); the server accepted the quote's total, no price mismatch                                                               |
| Q14 | Layout                                                        | No sideways scroll at 375px; notes under a line wrap inside the card; both states read at 375 and 1440px                                              |
| Q15 | Header total at 1440px, stored prices Rs. 4,350 but server Rs. 4,065 | Header shows Rs. 4,065 (one call on the home page); cart page shows the same subtotal and makes exactly one call (the header adds none)                |
| Q16 | Three "+" taps on the cart, notebooks to the 20% tier        | Header and cart subtotal both Rs. 6,060; one call for the whole burst                                                                                 |
| Q17 | Leave the cart for the shop by link                          | Header keeps Rs. 6,060 with no new call                                                                                                               |
| Q18 | Full reload on a shop page                                   | One call; header still Rs. 6,060                                                                                                                      |
| Q19 | Quote calls aborted, reload                                  | Header shows the stored-price figure (Rs. 8,700 for that cart); no error on the page                                                                  |
| Q20 | Phone width (375px), home page                               | The header total is hidden and makes no call; the cart page still prices itself (one call, Rs. 4,065); no sideways scroll                              |

Header and gate unit tests: `tests/unit/priced-cart-subtotal.test.tsx` (stored figure first then server price, one call per burst, reuse across pages and components, no call for an empty or unloaded cart, none on `/cart`, `/checkout`, `/checkout/`, one on `/cartoons`, none when not shown, silent fallback on failure and on a thrown error, filled by the cart page's quote). A deliberate breakage (no skip on the cart and checkout pages) was caught by three of them.

Not tested (FE 4b): the checkout gate in a browser (it only shows with `NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=true`, off here; it uses the same hook, unit-tested); a saved-checkout resume link in the browser (the code is put back in the cart and the quote decides; not clicked); a promo code that wins over spend and save, or loses to it ("beaten"), in the browser (hook and checkout tests only); gift wrap in the quote in the browser; a cart line whose product is gone or out of stock in the browser (unit tests only); a rate-limited quote; a bank transfer or online-payment order placed through the new path (the order body is covered by tests; only a COD order was placed); real phones; production or Neon (not touched).

## FE 4c: orders, tracking and admin order view show deals (2026-12-03, production build against the local backend and local Docker database)

Data: Quantity deal "Buy 3 save 10%" on the notebook (Rs. 950), spend and save "Rs. 300 off over Rs. 5,000", kit "Study Starter Kit" (2 notebooks + 1 punch, Rs. 2,900), switches on. Orders placed by the test customer: **A** 3 notebooks + 4 hole punches, **B** 3 notebooks + 2 kits, **C** 1 hole punch (plain). Same checks in the account view (customer), `/track-order` (guest lookup by email + order number) and the admin order view (admin), at 375 and 1440px.

| # | Case | Expected |
|---|---|---|
| O1 | Account, order A | Subtotal Rs. 8,565; note "Includes Rs. 285 off with sale and quantity prices"; delivery FREE; "Spend and save: Rs. 300 off over Rs. 5,000" −Rs. 300; Total Rs. 8,265; the notebook line says "Buy 3 save 10% · was Rs. 950 each · saved Rs. 285" and "Rs. 855 × 3" (not Rs. 0) |
| O2 | Account, order B | One kit block "2 × Study Starter Kit", Rs. 5,800, parts "notebook × 2", "hole punch × 1"; Subtotal Rs. 8,365, note Rs. 285 (the kit adds none), no discount row, Total Rs. 8,365 |
| O3 | Account, order C (plain) | No saving note, no discount row, no deal note; delivery Rs. 400 (before: always "FREE"); Total Rs. 1,900 |
| O4 | Account, collapsed list cards | A kit order's card shows "Study Starter Kit (kit) × 2 Rs. 5,800" once, not its parts with split prices |
| T1 | Track order A | Same note, spend and save row (−Rs. 300), delivery FREE, deal named under the line, Total Rs. 8,265 (before: the page showed no delivery and no discount, so it did not add up) |
| T2 | Track order B | One kit block, Total Rs. 8,365 |
| T3 | Track order C | "Delivery Rs. 400", Total Rs. 1,900, no saving note |
| M1 | Admin, order A | Same rows with colons; "Qty: 3 × Rs. 855"; deal note on the line |
| M2 | Admin, order B | Kit block with each part's SKU |
| M3 | Admin, order C | Shipping Fee Rs. 400, no note, no discount |
| W1 | All three screens, 375 and 1440px | No sideways scroll; text wraps inside the card; the saving note and deal note are readable |

Result: account 28/28 at 375 and 1440, tracking included; admin 6/6 at 375 and 1440. Backend test `tests/unit/order-tracking.test.ts` ("carries the price parts") pins the new tracking fields; frontend `tests/unit/order-pricing.test.tsx` (13 tests: deal note rules, kit grouping to the paisa, summary rows add up without subtracting the automatic saving, labels, hidden rows).

Not tested (FE 4c): an order with gift wrap or tax in the browser (rows are unit-tested); a promo-code order (no code exists in this local database; the discount row's plain "Discount" label is unit-tested); a manual order with a hand-priced line; a bank-transfer order; an order from before deals (unit-tested: no note); real phones; production or Neon (not touched).

## FE 5a: admin kits (2026-12-03, production build against the local backend and local Docker database, kits switch on locally)

Run at 375px and 1440px (Playwright, one admin login per run, 48 checks each, all passing). Local database restored afterwards (test kits deleted, Kits switch back to off).

| #    | Case | Result |
| ---- | ---- | ------ |
| K1   | Kits tab opens and lists the kit made in an earlier session (old data renders) | ✅ |
| K2   | No sideways scroll on the list, with a form open, or with the preview open (375px) | ✅ |
| K3   | Page address is made from the name until edited | ✅ |
| K4   | An empty form is refused with "Enter a kit price above 0"; a priced kit with no products is refused with "Add at least one product" | ✅ |
| K5   | Searching and adding a plain product, a product with options, and a second product with options; a plain product says it has no options; a product with options offers "The shopper chooses (3 options)" / "One fixed option" and defaults to chosen | ✅ |
| K6   | "One fixed option" shows a select with each option's price; picking 3x4 (Rs. 4,500) is reflected in the preview | ✅ |
| K7   | Create kit is locked before a preview | ✅ |
| K8   | Upload with Cloudinary blank: the API's failure ("Failed to upload image") is shown; a text file is refused in the browser; an `http://` address is refused; an `https://` address is listed as "Main" | ✅ |
| K9   | Preview shows parts, price each, stock, Rs. 4,620 / Rs. 6,000 figures, a "You save" figure, kits the stock allows | ✅ |
| K10  | After a preview, changing the price locks Create kit and shows "You changed the kit after this preview"; restoring the value unlocks it | ✅ |
| K11  | A product already in the kit shows "Added" and cannot be added again | ✅ |
| K12  | Create: "Kit created."; the row shows price, parts, `/kits/<slug>`, the saving, Live | ✅ |
| K13  | Edit opens with price and parts; with nothing changed, or only the name, Save changes needs no preview; changing a part quantity locks it until the value is restored or previewed | ✅ |
| K14  | Switching a product to "the shopper chooses" and previewing shows the warning that the options differ in price; the list row shows "2 warnings" and the first one | ✅ |
| K15  | A kit priced above its parts shows "Nothing (no saving)" and the no-saving warning in the preview | ✅ |
| K16  | Creating a second kit with a taken address shows the API's message ("A kit with the slug … already exists") and keeps the form open | ✅ |
| K17  | Switch off updates the badge to Off | ✅ |
| K18  | Copy asks for name and address, opens the copy in the form with its parts, lists it switched off; the tab count rises by 2 | ✅ |
| K19  | Archive asks for confirmation; the archived kit leaves the list; with "Show archived" it returns with no Edit / Archive buttons | ✅ |
| K20  | With the Kits switch off the tab shows "Kits are switched off in the shop…" and an on kit reads "Type switched off" | ✅ |
| K21  | Preview table fits a phone without sideways scrolling (found at 375px: price and stock columns were cut off; table tightened) | ✅ |

Automated and build: 703 unit tests green, `npm run build` clean, lint 435 of 440 warnings, `tsc` clean. Backend: route inventory and `kit-image-upload.db.test.ts` (4 cases: admin upload returns the address with folder `kits`, no file refused, wrong type refused, shopper 403 and signed-out 401) green; backend lint clean.

## FE 5b: kit shopping (2026-12-03, production build against the local backend and local Docker database, kits switch on locally)

Guest checks at 375, 768 and 1440px (Playwright, 24 checks each, all passing); signed-in, saved-checkout, switched-off and short-stock runs at 375px. Two kits in the local database: "Study Starter Kit" (fixed options, Rs. 2,900, saves Rs. 500) and "Tape and Pencil Kit" (the shopper chooses the tape colour, Rs. 1,200, saves Rs. 120).

| #    | Case | Result |
| ---- | ---- | ------ |
| S1   | Desktop navbar and mobile menu show "Kits" while a kit is live | ✅ |
| S2   | `/kits` lists both kits with the set price, struck parts total and "Save Rs. 500" / "Save Rs. 120"; no sideways scroll | ✅ |
| S3   | Kit page: Add disabled as "Choose options", says "Choose Osaka Tape above", three colour options; enabled after choosing | ✅ |
| S4   | Same colour added twice is one line (quantity 3); another colour is a second line; a kit with fixed options adds straight away | ✅ |
| S5   | Cart shows three kit rows, subtotal Rs. 7,700 (3 × 1,200 + 1 × 1,200 + 2,900), "Kits save you Rs. 980", header "5 items" and the header total Rs. 7,700 | ✅ |
| S6   | `+` re-prices from the server (Rs. 8,900); removing a kit leaves two rows | ✅ |
| S7   | `/kits/not-a-kit` and `/kits/Bad_Slug` are 404 | ✅ |
| S8   | Guest checkout: two kit blocks in the summary, Rs. 4,100 + delivery Rs. 400 = Rs. 4,500; placed; success screen; browser cart (items and kits) emptied | ✅ |
| S9   | The order in the database: four part lines, each kit's parts add up to its set price to the paisa (254.55 + 945.45 = 1,200; 1,620.59 + 1,279.41 = 2,900), kit name, kit quantity and `KIT` on every line, the chosen colour on the tape line, tape stock down by 2 | ✅ |
| S10  | Sign-in merge: a guest's kit (Red, quantity 2) reaches the account cart with its choice and the local line gets the account's id | ✅ |
| S11  | Signed-in add goes to the account (`cart_kits`); adding again is quantity 2 on one line; `+` and `-` in the cart update the account line (3, then 2); removing one line removes only that line | ✅ |
| S12  | Browser storage cleared: the account cart brings both kits back after a reload | ✅ |
| S13  | Signed-in checkout (no items sent): placed at Rs. 4,500, four part lines, chosen colour on the order, account kits emptied, browser cart emptied | ✅ |
| S14  | Kit rows of a signed-in shopper show real pictures (found while testing: a kit with no pictures of its own showed "No Image"; backend now falls back to the products' pictures) | ✅ |
| S15  | Saved checkout from the payment step stores both kits with quantity and choice; opening `/checkout?resume=…` in a fresh browser rebuilds both kits (quantity 2, Red) and the total (Rs. 5,300) | ✅ |
| S16  | Resume after a kit was switched off: the kit is dropped and the shopper is told | ✅ |
| S17  | Kits switched off in Admin → Features: no navbar link, `/kits` says "no kits on offer", the kit page is 404, a kit already in the cart says "no longer available. Remove it to continue." and Proceed is blocked; removing it empties the cart; switching back on brings the kits back | ✅ |
| S18  | Short stock in the cart (2 kits, 1 hole punch left): "Only 1 available. Change the quantity or remove it", checkout blocked; lowering to 1 clears it and unblocks | ✅ |

Automated and build: 754 unit tests green, `npm run build` clean (`/kits` static, `/kits/[slug]` on demand), lint 436 of 440 warnings, `tsc` clean. Backend: `internal-signature.test.ts` (70, with `/kits` and `/kits/slug/…` as signed service reads) and the kit integration suites (77, with QK12 for the picture fallback).

## FE 6: the whole feature in a real browser (2026-12-03, production build against the local backend and local Docker database on port 5455)

Widths: 375px first, then 768 and 1440px. Fixtures (added through the admin API, removed afterwards): seven campaigns (live with a 10% Cash Book sale and a kit; kits only; ended; future; switched off; archived; homepage banner), the two test kits, the existing "Buy 3 save 10%" quantity deal on the Spiral Notebook and the "Rs. 300 off over Rs. 5,000" spend deal. Standard delivery is free above Rs. 4,500, else Rs. 400.

### A. The four switches (143 checks per width, all pass at 375, 768 and 1440px)

Switches flipped through Admin → Features. States: all on; Timed sales off; Quantity deals off; Spend and save off; Kits off; all off; all on again.

| # | Case | Result |
| - | ---- | ------ |
| A1 | Product page price (JSON-LD): Rs. 720 with Timed sales on, Rs. 800 off | ✅ |
| A2 | "Buy more and save" tier table on the Spiral Notebook page: shown only with Quantity deals on | ✅ |
| A3 | Navbar "Kits" link, `/kits` list and kit page (200 or 404): only with Kits on | ✅ |
| A4 | Campaign page 200 while any deal switch is on, 404 with all four off; its kit section only with Kits on; homepage banner follows the same rule | ✅ |
| A5 | Admin Deals: each of the Sales, Quantity, Spend and save and Kits tabs shows "…switched off in the shop" exactly when its own switch is off | ✅ |
| A6 | Admin manual-order form: the kit picker exists only with Kits on | ✅ |
| A7 | Mixed basket in the cart, total per state, equal to the API's own quote for the same basket: all on Rs. 11,185; sales off 11,265; quantity off 11,470; spend off 11,485; kits off 9,985 (kit flagged "no longer available" and Proceed blocked); all off 10,650 | ✅ |
| A8 | Cart shows the deal name, sale price, spend and save and kit exactly when each is on; no sideways scroll | ✅ |
| A9 | The signed cache-clearing call (`/api/revalidate-catalog`) is accepted | ✅ |

### B. One basket, every road to an order

Basket: Spiral Notebook × 3 (quantity deal, Rs. 855 each), Paper Tray × 3 (Rs. 6,000), Cash Book Register (sale, Rs. 720), Hot Glue Gun (gift wrapped), kit with a chosen colour (Rs. 1,200). Goods Rs. 11,285, spend and save −Rs. 300, gift wrap Rs. 200, free delivery: **Rs. 11,185**.

| # | Case | Result |
| - | ---- | ------ |
| B1 | API quote says Rs. 11,185 (goods 11,285, discount 300 `SPEND_AND_SAVE`, gift wrap 200, delivery 0) | ✅ |
| B2 | **Guest** (375, 768, 1440px): cart, checkout summary and success screen all Rs. 11,185; browser cart emptied; no sideways scroll on the success screen | ✅ |
| B3 | **Signed-in customer** (375px; server cart built with items and kit): cart, checkout and success all Rs. 11,185; account cart emptied | ✅ |
| B4 | **Manual-order form** (375, 768, 1440px): summary Rs. 11,185 ("Includes Rs. 365 off with sale and quantity prices", gift wrap Rs. 200, delivery Free, spend and save −Rs. 300); accepted by the server (this also puts a quantity deal inside the manual form in a real browser) | ✅ |
| B5 | Every stored order (guest, signed-in, manual): total 11,185.00; discount 300 with the deal's name; delivery 0; gift wrap 200; item savings 365 (notebooks 285 + sale 80); line totals add up to 11,285; the kit's two part lines add up to exactly 1,200.00; stock down by 3, 3, 1, 1 | ✅ |

### C. A sale starting and ending live (375 and 1440px, 11 checks each, all pass)

Backend started with only the deal scheduler; a 20% sale on Hot Glue Gun (Rs. 800) created to start 50 s and end 150 s later; **no manual cache clear anywhere**.

| # | Case | Result |
| - | ---- | ------ |
| C1 | Before the start: product page and quote say Rs. 800; checkout review screen opened with Rs. 1,200 (800 + 400 delivery) | ✅ |
| C2 | Start: the quote reprices to Rs. 640 within a second of the boundary | ✅ |
| C3 | Start: the server-rendered product page shows Rs. 640 (55 s after creation), because the backend's signed call cleared the storefront cache | ✅ |
| C4 | Start: Place Order on the old screen is stopped: "Prices changed: your total is now Rs. 1,040. Please check your order and place it again."; nothing was placed | ✅ |
| C5 | Placing again goes through at Rs. 1,040; the stored line is `SALE` "QA6 Boundary", unit Rs. 640, regular Rs. 800 | ✅ |
| C6 | End: the quote returns to Rs. 800 at the boundary and the product page at 151 s, again without a manual clear | ✅ |

### D. Campaign page states (375, 768, 1440px; 22 checks each pass)

| # | Case | Result |
| - | ---- | ------ |
| D1 | Live: heading, "Ends …" label, kit section, sale product at Rs. 720 (struck 800), one `main` landmark, no sideways scroll | ✅ |
| D2 | Kits only: kit card, no "offers are being set up" text, no empty product section | ✅ |
| D3 | Ended: page is served (200), `noindex, follow`, "This offer has ended" with a Shop link, no "Ends …" label, no kits or products; sitemap lists the live campaigns and not this one | ✅ |
| D4 | Future, switched off, archived: 404 | ✅ |
| D5 | Ten unknown or malformed addresses (unknown, `Bad_Slug`, `UPPER`, `a--b`, 90 characters, near-miss slugs, `wp-admin`…): all 404 and **zero** campaign or product calls to the backend; `/products`, `/kits`, `/about` still win over the campaign route | ✅ |
| D6 | Homepage banner: exactly one, from the campaign that ends soonest, linking to it, at least 36px tall, inside the screen | ✅ |
| D7 | Browser clock moved 11 days on an open campaign page: "This offer has ended", kits and products gone, no reload; moved 4 days on the homepage: the banner disappears | ✅ |

One further check, "`/admin.php` is 404", was my wrong expectation and was removed: the proxy sends any signed-out `/admin…` address to login (no content shown). The run was not repeated after removing it; the other 22 checks were unchanged.

### E. Responsive and accessibility smoke (78 checks, all pass)

Ten shop pages (home, `/kits`, two kit pages, product with tier table, product on sale, campaign, ended campaign, cart and checkout with the mixed basket) and four admin pages, every Deals tab and the five "new" dialogs, at 375, 768 and 1440px: no sideways scroll, no unnamed visible button or link (the whole-card overlay links are `aria-hidden` by design and were excluded), one `main` landmark on shop pages, no console or page errors. A first run failed on those overlay links (my check was too strict) and a second finding became a fix: the category rows in the Sales and Quantity forms were 20px tall; now 44px (231 rows measured). The run was not repeated after that fix.

### F. Access (12 checks at 375px, all pass)

| # | Case | Result |
| - | ---- | ------ |
| F1 | Signed out: `/admin/deals`, `/admin/orders/new`, `/admin/features` go to login | ✅ |
| F2 | Customer: the same three addresses do not open (sent to the shop home) | ✅ |
| F3 | Moderator (temporary account, deleted afterwards): `/admin/deals` and `/admin/features` do not open (sent to the dashboard) | ✅ |
| F4 | Moderator on the manual form: no price override, no discount section, no delivery-fee override; the staff quote works (goods 7,920, spend and save −300 applied by itself, total 7,620); the order is accepted and stored at 7,620 with the deal's name and source MANUAL | ✅ |

### Defects found by this run, both fixed

| # | Found at | What | Fix and proof |
| - | -------- | ---- | ------------- |
| X1 | Manual form at 1440px | A quantity typed on one line while another product was still loading was overwritten (3 became 1) | `ItemPicker` builds on the latest lines; `ManualItemPickerRace.test.tsx` fails without it; reproduced and re-checked in the browser; manual order re-run at 375, 768 and 1440px |
| X2 | Admin target picker, 375px | Category rows 20px tall (shared `CategorySelector`) | Rows 44px, whole row tappable; 231 rows measured |

### Notes for the next person who runs this

- **Local clock drift.** Start the storefront with a test-only preload (`NODE_OPTIONS=--require one-clock.cjs`, containing `Date.now = () => Math.round(performance.timeOrigin + performance.now());`). Without it the Next cache stops clearing after a few minutes of uptime and a switch or price change looks "stuck" (the first run of track A showed this: 16 false failures). Never put it in the app.
- **Sentry.** The storefront build has the real Sentry address in it, so a local browser run sends events to the real project. Block `sentry.io` in the browser context (Playwright `context.route(/sentry\.io/, r => r.abort())`).
- **Stale seed data.** A campaign created straight in the backend is not seen by the cached storefront until its catalogue tag is cleared (use the signed call). Delete test campaigns before the backend suites: two of them assert that no campaign exists.
- **Overlapping runs.** Track A flips the global switches: never run two at once (a second run turned 143 passes into 46 failures).
- **Tokens and limits.** The admin token saved by a script expires in minutes; logins are limited to about 5 per window (restart the backend to reset).
- **The scheduler wrapper** must wait for the API to answer before starting the deal scheduler (a wrapper that starts it at once logs "Database not connected"); use an `.mts` file so top-level `await` works.
- **Stock.** About a dozen orders used up the local test stock; the app refused the next order correctly. Top it up between runs.

## Not tested (FE 6)

- Customer checkout at 768 and 1440px (layout is the same component as the guest run; only 375px was driven for the signed-in path).
- Bank-transfer and card payments, saved checkout, promo codes (the owner does not use them), order emails (sending is off locally), wishlist and the account order list with a deal order.
- Moderator at 768 and 1440px; a customer using the manual form's quote endpoint directly (backend tests cover the 403).
- A campaign page when the kit read fails (code path only); real phones and other browsers; production or Neon (not touched).
- Tracks D and E were not repeated after the small edits described above.

## FE 5c: campaign page kits, sitemap, manual orders (2026-12-03, production build against the local backend and local Docker database, deal and kit switches on locally)

Seed (admin API, removed afterwards): campaign "QA Back to School" (a 10% sale on Cash Book Register Rs. 800 and the Tape and Pencil Kit) and campaign "QA Kits Only" (Study Starter Kit, no sale). Existing local deals: quantity "Buy 3 save 10%", spend "Rs. 300 off over Rs. 5,000".

| #   | Case | Result |
| --- | ---- | ------ |
| C1  | Campaign with a kit and a sale: "Ready-made kit" (singular), one card linking to `/kits/tape-pencil`, set price Rs. 1,200 struck Rs. 1,320, "Save Rs. 120"; sale products still shown below (375, 768, 1440px) | ✅ |
| C2  | Kits sit above the sale products; exactly one `main` landmark; no sideways scroll | ✅ |
| C3  | Campaign of only a kit: kit shown, no "offers are being set up" text, no empty product section; the card opens the kit page | ✅ |
| C4  | `sitemap.xml` lists `/kits`, both kit pages and the live campaign page | ✅ |
| M1  | Manual form opens; the kit select lists the live kits with prices | ✅ |
| M2  | Sale product: the line shows "QA Sale 5c: Rs. 720 each, saves Rs. 80" and Rs. 800 catalogue; Goods Rs. 720; "Includes Rs. 80 off with sale and quantity prices" | ✅ |
| M3  | Add the kit without choosing the colour, press Create order: "Choose an option for every part." beside the kit | ✅ |
| M4  | Choose the colour: Goods Rs. 1,920 (720 + 1,200); kit line shows "Rs. 1,200 each", "Saves Rs. 120 against the products one by one", no price field or override | ✅ |
| M5  | Kit quantity stops at 10 | ✅ |
| M6  | Add a Rs. 4,000 product (qty 1): no spend and save yet (only full-price goods count: 720 is a sale price and a kit never counts) | ✅ |
| M7  | Quantity 2 (8,000 of full-price goods): "Spend and save: Rs. 300 off over Rs. 5,000 −Rs. 300", total Rs. 9,620 | ✅ |
| M8  | Admin discount 100: spend and save still applies, note says it is used instead, total unchanged | ✅ |
| M9  | Admin discount 800: plain "Discount −Rs. 800" wins, note says it saves more, total Rs. 9,120 (500 lower) | ✅ |
| M10 | Override one line's price to 500: Goods Rs. 9,700 (500 + 1,200 + 8,000); the line is outside the deals | ✅ |
| M11 | **Order A** (sale + 2 × Rs. 4,000 + kit with chosen colour, spend and save): form total Rs. 9,620; the server accepted it | ✅ |
| M12 | **Order B** (hand-priced line 2 × 500, 2 × Rs. 4,000, Study Starter Kit, staff discount 100): form total Rs. 11,600; accepted; stored discount 300 with reason "Spend and save: Rs. 300 off over Rs. 5,000" and the deal name (the typed 100 was replaced) | ✅ |
| M13 | **Order C** (kit only, Rs. 2,900 + delivery Rs. 400): total Rs. 3,300; accepted; the stored kit lines add up to Rs. 2,900 (1,620.59 + 1,279.41, `KIT`) | ✅ |
| M14 | Backend stopped while editing: "Network error occurred" with Retry, Create order disabled; backend back, Retry: enabled, error gone | ✅ |
| M15 | Kits switched off in the backend only (storefront list still cached): add the kit anyway: "This kit is no longer available", Goods Rs. 0, Create order disabled; removing the kit clears it | ✅ |
| M16 | Manual form at 375, 768 and 1440px: 18 checks each pass (the M2 to M10 steps), no sideways scroll, no console errors | ✅ |

Automated and build: 780 unit tests green (CampaignKits 5, manualOrderQuote 20, kit-display +1), `npm run build` clean, lint 436 of 440 warnings, `tsc` and Prettier clean. Backend: `kits-api.db` 40 (KU4 now lists `campaignSlug`, new KU4b), whole suite 107 suites / 2,092 tests, lint 288 (cap 288).

Local data restored afterwards: campaigns, the sale and the kit links removed, the four deal switches back to their old values. Three local QA orders (names "QA A", "QA B", "QA C") and their stock use remain, like the earlier test orders.

## Not tested (FE 5c)

- A moderator using the manual form (no moderator account locally; the quote works for any staff role and the price controls were not touched).
- A quantity deal inside the manual form in the browser (the engine and the quote are backend-tested; the local "Buy 3 save 10%" deal did not match the test products).
- Gift wrap on a hand-priced line and a delivery-fee override in the browser (unit-tested).
- A campaign ending while its page is open (clock rule unit-tested); the kit section when the kit read fails (code path only).
- Real phones, other browsers; production or Neon (not touched). Bank-transfer and "already paid" manual orders with kits.

## Not tested (FE 5b)

- Kits on a campaign page, in the sitemap, and the manual-order kit picker (5c).
- A kit ending or starting while a page is open, in a browser (the clock rule is unit-tested; the signed server-side call is FE 2 case S6).
- A kit with an end date in the past on a cached page in the browser (unit-tested).
- Real phones, other browsers; production or Neon (not touched).
- Order emails (backend collapses kits; not re-checked here). A real Cloudinary picture on a kit uploaded through the admin form (5a).
- Two kits at once reaching the stock limit through the browser (backend race tests cover it).

## Not tested (FE 5a)

- A real upload to Cloudinary (the account was left out on purpose: the three Cloudinary variables were blank, so only the failure path ran in the browser; the success path is covered by the backend test with a fake uploader and by the same pattern as the campaign hero).
- A kit inside a campaign (the window check is unit-tested; the API repeats it).
- A kit that has a start date in the future or an end date in the past in the browser (status logic is unit-tested).
- Moderator or customer opening the page (the admin routes' roles are covered by the backend route inventory); real phones; production or Neon (not touched).
- The shop side of kits: pages, cart, checkout, orders (5b and 5c).

## Not tested (FE 4a)

- A product with options in the browser (the option-by-option tier prices are unit-tested against the API shape only).
- A mixed-group deal with a category or brand target in the browser.
- Editing a deal that is inside a campaign (the window check is unit-tested; the API repeats it).
- Archive of a quantity deal (spend deal archive and the shared confirmation were not clicked in this run; the archive action is the same call as for sales).
- Moderator or customer opening the page; real phones; production or Neon (not touched).
- Cart, checkout, orders: FE 4b and 4c.

## Not tested (FE 3)

- The upload of a large real hero picture, and its look on a real phone.
- A campaign ending while someone has the page open, in a browser (covered by unit tests with a faked clock; the signed server-side call is the FE 2 case S6).
- Search-engine output (sitemap and `noindex` were read in code and metadata tests, not in a crawler).
- Production or the Neon database (not touched).

## Not tested (FE 1 and FE 2)

- A moderator or customer opening the page in a browser (covered by the unit test of the access rule only).
- Real phones, other browsers, Safari date-picker behaviour.
- Cart, wishlist, account and checkout with a sale (BE 3 / FE 4).
- A sale that starts while a page is open (a cached page shows the new price after the signed call or a reload).
- Production or the Neon database (not touched).
