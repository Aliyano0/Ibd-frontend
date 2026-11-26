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
