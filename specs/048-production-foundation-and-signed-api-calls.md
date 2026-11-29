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

## 7. Sizes and colours in the cart (fixed 2026-11-27, backend spec 051 §7.6)
A product with sizes or colours could reach the cart with none chosen, and was then charged its base price.

| Way in | Was | Now |
|---|---|---|
| Grid, list and carousel cards | "Add to Cart" added no option | **Choose options** opens the quick view |
| Quick view, product page | Button on while options loaded | Off with "Loading options..." or "Select an option" |
| Wishlist | Added no option | **Choose options** links to the product page |
| Sign-in cart merge | Sent no option to the account; two sizes of a product became one line | Lines are product **plus** option, and the option is sent |
| Order again | Added the base product at its base price | Same option at today's price; asks to choose when the old order had none |
| Cart saved earlier | Went through to the order | The line is marked, checkout is off and `/checkout` returns to the cart |

Also fixed because they are part of the same paths:
- Removing, or changing the quantity of, one size changed **every** size of that product in the browser's cart. The
  store now matches exactly one line, and cart lists are keyed by product plus option.
- The signed-in wishlist was built with no stock status, so by the code its "Add to Cart" button was always off, and
  its price was text (`"Rs. 520"`) where a number is read. It now keeps numbers and the stock status.

**Prices.** Cards, search and wishlist show the lowest option price, with **From** only when option prices differ. The
was-price and discount appear only next to the product's own price. Price filters and sorting still use the product's
base price, as do the product page's search-engine data (structured data and metadata).

**Stale data.** Listings are cached for a day and guest wishlists live in the browser, so the card can be out of
date. Before adding any line without an option the button asks the stock check, which answers `requiresOption`
(never cached); the cart page asks the same for saved lines without one.

**Compatibility.** With a backend that does not send the new fields, the storefront behaves as before apart from the
loading, product page, sign-in, reorder and cart-line fixes.

Code: `lib/variantOptions.ts`, `lib/cartLines.ts`, `hooks/useLinesNeedingOption.ts`, `components/Buttons.tsx`.

## 8. Guest orders did not send the chosen option (fixed 2026-11-27)
The cart held the size or colour, but `useOrderSubmission` left `variantId` out of the guest order's `items`. Saved
checkouts, add to cart and the sign-in merge sent it. Signed-in orders are built from the saved cart.

Checked locally against the backend version that was live that day (`3f4f7a9`):

| Guest orders an option product | Result |
|---|---|
| Option price differs from the base price | Refused: "Price mismatch detected" |
| Option price equals the base price | **Accepted with no size or colour** |
| With the option sent (either price) | Accepted, option and its price saved |

With backend spec 051 §7.6 and the old request, **every** guest order with an option product would be refused. So this
fix must be live no later than that backend. It works with the live backend too, so it can ship first. The change
applies cleanly to `main` at `162cf39`.

**Released 2026-11-27, ahead of the rest** (owner approved; GitHub Actions limit used up, and `main` had no workflows,
so no CI ran): `main` `72fe16a` holds only the code change and its test. A trial merge of that `main` into this branch
was clean. Roll back to `162cf39`.

**Why §7's checks missed it:** the browser checks stopped at the cart. After a cart or checkout change, place guest
and signed-in orders through the checkout screens locally and read the saved order lines.

## 9. Order screens did not show the chosen option, and linked by id (fixed 2026-11-29)
A live order for the ORO Inventer Rollerball Pen in Green printed "Green" in both emails, but the customer order
list/details, the admin order details and the guest tracking page showed only the product name. Separately, product
links on those order screens used `item.productId`; `/product/[slug]` resolves by slug only, so every such link
returned 404.

`lib/orderItem.ts` now reads `variantName`/`variantAttributes` from the line and builds the link from
`item.product.slug`. All four screens use it. When the product has been deleted (no `product` on the line) the name
is plain text rather than a link that 404s. The backend had to add the two variant fields to the guest tracking
answer too (backend spec 051 §7.9); the other order answers already carried them.

`tests/unit/order-item.test.ts` covers attribute objects, JSON-string attributes, the name fallback, slug links,
the missing-product case and a guard that no screen builds `/product/${productId}` again.

**Rollout:** bundled with the spec 052 brand-filters release, after the 2026-11-29 foundation release.

