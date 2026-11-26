# 048 — Production foundation, price formatting, skeletons and signed API calls

Backend half: `ibd-backend/specs/051-production-foundation-and-signed-api.md` (signature format, modes, rollout and
secret rotation are defined there).
Progress: [048-Progress.md](./048-Progress.md) · Tests: [TEST-CASES](./048-production-foundation-and-signed-api-calls-TEST-CASES.md)

## 1. Foundation
- Node 24 (`.nvmrc`, `engines`), Next.js 16.4.6, React 19.3, `next-auth` 5.0.0-beta.32; other dependencies updated.
- ESLint stays on **9**: `eslint-plugin-react`, which `eslint-config-next` uses, crashes on ESLint 10.
- Lint ratchet: legacy rules are warnings and `lint:ci` allows at most 441. Lower it as they are fixed.
- Prettier, checked in CI.
- CI: `checks` (format, lint, typecheck, tests, build), `audit` (high/critical, named exceptions only), `gitleaks`,
  `semgrep`. Dependabot weekly with a 14-day cooldown. Vercel still builds and deploys `main`.

## 2. Price formatting
`lib/currency.ts` is the only place a rupee amount becomes text (`formatPrice`, `formatNumber`; `formatRs` in
`lib/shipping.ts` uses it). It uses `Intl.NumberFormat` with a **fixed** locale, so server and browser always print
the same text and there are no hydration mismatches.

Grouping is in international thousands (`Rs. 1,234,567`) through the `en-PK` locale, which Node 24 and current
Chromium both format this way, and which the backend's order emails already use. Lakh grouping (`en-IN`) was built
first and reverted on 2026-11-26 at the owner's request: catalogue prices are under 50,000, where the two look the
same. To switch, change `PRICE_LOCALE` and the expected values in `tests/unit/currency.test.ts`. Whole amounts have
no decimals; paisa show as two digits.

Visible formatting does not affect search markup: product pages give Google the raw number and
`priceCurrency: "PKR"` in JSON-LD (`components/structured-data/ProductSchema.tsx`).

### The XPay panel says "PKR"
The two amounts in `app/(protected)/checkout/components/XPayPaymentPanel.tsx` ("Amount to pay" and "Pay Now") read
`PKR {formatNumber(total)}`, the gateway's currency code. They use the same grouping as the rest of the site. To
show "Rs." there later, replace both with `{formatRs(total)}`. A comment at the first one says so. The text inside
XPay's own card form is drawn by XPay and cannot be changed from this code.

## 3. Skeletons
`components/ui/skeleton.tsx` is the one set of loading placeholders (primitives, product card and grid, admin table
and card list, stat grid, detail and full-page layouts). Each layout matches the real one at phone and desktop widths,
is announced once to screen readers, and respects reduced motion. Route placeholders (`loading.tsx`) exist for
products, product detail, pending order, account and admin. A test blocks new one-off skeletons.

## 4. Signed API calls
Every server-side call goes through `backendFetch` (`lib/backend-fetch.ts`); `lib/internal-signing.ts` holds the
signing. Without `INTERNAL_API_HMAC_SECRET` it is plain `fetch`.

| Call | Signed as |
|---|---|
| Public catalogue `GET` without a token | `service:web`, **static** (no timestamp) |
| Anything else | `visitor`: timestamp, visitor IP and browser from the platform's headers |
| A token refresh where request headers cannot be read | `service:web`, timed |

Rules that matter when changing this code:
1. **Nothing per-request on a cached read.** Next puts every header into its fetch cache key.
   `cachedFetch` may only be used on endpoints in `SERVICE_GET_PREFIXES`; a test enforces it.
2. **A public read must not call `headers()`**, or static and ISR pages become dynamic.
3. The signer judges a path after URL normalisation, so `../` in a slug cannot borrow the public signature.
4. `SERVICE_GET_PREFIXES` exists in both repositories; change them together.
5. A new backend call must use `backendFetch`; a test fails on a bare `fetch(` in `app`, `lib`, `components`,
   `hooks`, `store` or the auth files.
6. `INTERNAL_API_HMAC_SECRET` must never get a `NEXT_PUBLIC_` prefix.

The Google sign-in links are the only browser-to-API calls, and the API does not require a signature on them.

## 5. Product structured data (added 2026-11-26)
Two older claims in `components/structured-data/ProductSchema.tsx` were wrong:
- `priceValidUntil` was fixed at `2026-12-31`. Google's merchant listing guide says a listing may not display once
  that date has passed. Removed: prices have no scheduled end.
- `shippingRate` was `0`, which Google reads as free shipping, and transit was a fixed 2–3 days.

Delivery now comes from the **standard** method in the database through `getStandardDelivery` (`lib/shipping.ts`),
for a one-item order of that product, following the backend's rule: free at or above the threshold, otherwise the
conditional cost, else the base cost. Transit days are read from the method's `duration` ("2-4 business days");
handling is 0 so the total equals what the site promises. If the wording has no numbers, delivery time is left out;
without shipping data, the whole delivery block is left out. Overnight delivery is not described.

Changing a rate in Admin → Shipping updates the markup with the page (the `shipping` cache tag). A direct database
edit does not clear the caches.

The cart, the checkout hook and the method picker still each have their own copy of the cost rule.

## 6. Rollout
Set `INTERNAL_API_HMAC_SECRET` on Vercel and deploy **before** the backend gets the secret. Full order: backend spec
051 §5.
