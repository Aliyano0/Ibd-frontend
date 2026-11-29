# Test cases — frontend spec 048

## Automated (2026-11-26)
`vitest`: **27 files, 330 tests passed** (two quarantined files excluded, see Progress). `format:check` and
`typecheck` pass. `lint:ci`: 0 errors, 441 warnings (the cap). `npm audit`: 0 advisories.

| Suite | Covers |
|---|---|
| `tests/unit/currency.test.ts` | Thousands grouping, paisa, negatives, missing and non-numeric values |
| `tests/unit/no-raw-price-formatting.test.ts` | No price formatted outside `lib/currency.ts` |
| `tests/components/skeleton.test.tsx`, `tests/unit/no-adhoc-skeletons.test.ts` | Shared skeletons and their accessibility; no one-off skeletons |
| `tests/unit/internal-signing.test.ts` | Shared vectors; which calls are public reads; identical headers over time; no `headers()` on a public read; visitor signing over the exact body; `../` cannot borrow the public signature; proxy fallback; Next errors pass through; unsignable bodies refused; plain `fetch` without a secret |
| `tests/unit/backend-fetch-coverage.test.ts` | No bare `fetch(` for backend calls; every cached endpoint is signed without a timestamp |

## Product structured data (2026-11-26)
`tests/unit/product-schema.test.tsx`, 19 cases: cost below, at and above the threshold; base-cost fallbacks; reading
day ranges and refusing other wording; no active standard method; PKR with no end date; delivery left out without data.
Suite total after it: **28 files, 349 tests passed**.

| # | Steps (local production build, rates set to production's) | Result |
|---|---|---|
| S1 | Served markup for a Rs. 950 product | shipping 400, transit 2–4, no `priceValidUntil` ✅ |
| S2 | Rs. 6,000 and Rs. 8,000 products | shipping 0 ✅ |
| S3 | Cart for the Rs. 950 product | Rs. 400 below Rs. 4,500; overnight Rs. 700 ✅ |

After deploying: check one product under and one over the free-delivery amount in Google's Rich Results Test.

## Local end-to-end (2026-11-26, production build, local backend in `enforce`)
| # | Steps | Result |
|---|---|---|
| L1 | Build with and without the secret, compare route tables | Identical ✅ |
| L2 | Load `/`, `/products`, a product page and `/faq` three times | 3 API requests, then 0 and 0 ✅ |
| L3 | At 375 px: wrong-password login; unknown order lookup | Normal messages, no page errors ✅ |
| L4 | `/user` with a current session, then with an expired access token | Page opens; the refresh reaches the API signed ✅ |

## Local walk-through (2026-11-26, local Docker database, backend in `enforce`)
17 public pages, a guest order, customer and admin pages, an admin price change and a receipt upload: see backend spec
051 test cases D1–D7. No browser errors. After an admin save, the production build showed the new price on the first
load; `next dev` lagged behind.

## Manual — after deploying
| # | Case | Expected |
|---|---|---|
| M1 | Prices on product cards, cart, checkout, order emails page and admin | `Rs.` with thousands grouping (`Rs. 100,000`) |
| M2 | XPay panel | `PKR` with the same grouping |
| M3 | Slow connection on products, a product, account, admin, at 375 px and desktop | Placeholders match the layout; no jump |
| M4 | Vercel → Observability: function use and cache hit rate for a day after setting the secret | No rise beyond the one-time refill |
| M5 | Backend spec 051 M1–M7 | Pass |

## Sizes and colours in the cart (2026-11-27, spec §7)
Automated: `tests/unit/variant-options.test.ts`, `tests/unit/cart-lines.test.ts`,
`tests/components/AddToCartOptions.test.tsx`. All tests: 31 files, **388 passed**. Format, type check and production
build pass; lint 0 errors, 440 warnings (the new limit).

Browser, production build against a local backend and a throwaway local database, other hosts blocked:

| Check | Widths | Result |
|---|---|---|
| Guest: "From" price, Choose options, chosen size and price added, button off while options load, plain product added from its card, product page, saved line marked and checkout blocked, removing and changing one size only, search price | 375, 1440 | Pass |
| Signed in: sign-in keeps two sizes and sends both, wishlist (Choose options; plain item added at a real price), Reorder | 375, 1440 | Pass |
| Card buttons fit and are centred, no sideways scroll: grid, list, home carousel (longer label swapped into its buttons, as the local home page has no product with options) | 320, 375, 768, 1440 | Pass, after reducing the phone padding: at 320 px the label ran into the right padding |

Only page error: Vercel's analytics script, which does not exist locally.

Not covered in a browser: the wishlist button before this fix; a storefront running against the old backend.

### Manual — after deploying (backend first)
Save any product in the dashboard first, to refresh cached listings.

| # | Case | Expected |
|---|---|---|
| V1 | A card of a product with different option prices | `From Rs. …`, **Choose options**, no discount badge |
| V2 | Choose options → pick a size → add | The cart shows that size at its price |
| V3 | Product page of the same product | The preselected or picked size is what is added |
| V4 | A product without options | Adds from its card as before |
| V5 | Two sizes in the cart: change and remove one | The other line does not change |
| V6 | Guest with two sizes signs in | Both lines, each with its size, on another device too |
| V7 | Signed-in wishlist | Plain items can be added; items with sizes link to the product |
| V8 | A cart saved before the release that has a product without its size | Marked; checkout off until removed and added again |

## Secret scan and merge commits (2026-11-27)
`.github/scripts/gitleaks-scan.sh` is the backend's fixed copy (backend spec 051 test cases, same heading): merge
commits are compared with their first parent, so conflict resolutions are scanned and merges no longer fail the job.
Checked with gitleaks 8.30.1: the throwaway-repository cases, this branch's commits since `main`, and a simulated
release merge. Every commit read, no leaks.

## Guest order options and delivery method (2026-11-27, spec §8, backend spec 051 §7.7)
`tests/unit/checkout-order-items.test.tsx` (4 cases): each guest line is sent with its option; none for a plain
product; the delivery method is sent; a signed-in order sends no lines. The first failed before the fix. Local:
32 files, **392 passed**; format, type check and production build pass; lint 0 errors, 440 warnings.

Local production builds of both apps, throwaway database, 375px, cash on delivery, orders placed with the checkout
buttons and then read from the database. Email, jobs and online payment were off.

| # | Order | Saved | Result |
|---|---|---|---|
| O1 | Guest: Whiteboard 2x3 and 3x4, Osaka Tape White, a plain product | All four lines; options 2x3, 3x4, White, none; prices 2500, 4500, 520, 950; each option belongs to its product | ✅ |
| O2 | Same order, 8470 | Standard Delivery, free above the threshold, total 8470 | ✅ |
| O3 | Guest: Whiteboard 2x3 | Standard Delivery 400, total 2900 | ✅ |
| O4 | Signed in: Whiteboard 6x4, Overnight | 6x4 at 8000, delivery 700, total 8700 | ✅ |

No page errors. Not run: bank transfer and online payment through the screens (bank transfer uses the same request
builder; online payment's saved checkout already sent options), and other screen widths (no layout change).

### The early release of this fix (2026-11-27)
- On `main` code: the new test failed without the change and passed with it. Full suite before and after: the same
  11 failures in 3 files already on `main`, no new ones; 287 → 291 passing. Types and production build pass.
- O1 to O4 repeated with the release build and the live backend version (`3f4f7a9`) run locally: all passed. A first
  run placed the signed-in order as a guest because that checkout had no `AUTH_SECRET`; rerun in full with a local one.
- After the deploy: Vercel production succeeded; `/`, `/cart`, `/checkout` and a product page answered 200, and the
  served checkout script sends the option. No orders were placed on the live site.

### Order screens: option and product link (spec §9, 2026-11-29)
Live order: ORO Inventer Rollerball Pen in Green. Both emails printed the colour; the customer order list/details,
the admin order details and guest tracking showed only the name. Product links used the id and returned 404.

`tests/unit/order-item.test.ts` (9 cases): attribute object → "colour: Green"; JSON-string attributes; name fallback;
no attributes → no line; malformed JSON does not throw; slug link; no product → no link; and a scan that fails if a
screen builds `/product/${productId}` again. Local: 33 files, 401 passed; format, types and build pass; lint 0 errors,
440 warnings. To check by hand after release: open one option order on both screens, confirm the colour is shown and
the product link opens the product page.

