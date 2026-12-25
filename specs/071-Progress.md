# 071: Progress — Meta Pixel

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Pixel + all events (browser) | §1–§3: loader, 11 events, admin guard, CSP hosts, noscript image | ✅ built + browser pass | 2026-12-20 | Typecheck, lint, prettier, production build pass; unit tests 1443/1443; browser pass 24/24 (B8, B11, B13 not runnable locally, see test cases §2) |
| 2. Conversions API (server copies) | §4.2 | ⏸ on hold | 2026-12-20 | The business is not yet registered on the client's Meta account, so no access token can be made. Resume when it is: owner's yes + token. Plan: Purchase, CompleteRegistration, Lead from the existing server actions |
| 3. Release | `NEXT_PUBLIC_META_PIXEL_ID` on Vercel, push `main`, check in Events Manager → Test events | ✅ live | 2026-12-20 | Commit 436eab6 pushed to `main`, CI green. Owner set the variable and redeployed; live homepage carries the Pixel tag with the ID (read-only check). Test cases §3 (Events Manager) left for the owner |
| 4. Private addresses (D10) | Pixel kept off pages with a private code in the address | ✅ built + browser pass, ⏳ not committed or released | 2026-12-25 | Tests 1583/1583, typecheck, lint, prettier, production build; browser 14/14 (test cases §4) |

## Phase 1 — what was built (2026-12-20)
- `lib/metaPixel.ts`: ID + switch (D5), `trackPixel` with eventID and early-event queue, cart/basket helpers,
  `trackPurchase` (once per order per tab, id `purchase-<orderNumber>`), `contactMethodFor`, `pixelBaseCode`
  (Meta loader + `init` with matching data + first PageView + queue flush; `<` escaped in the JSON; the first
  version also set `disablePushState`, removed after the browser pass, see below).
- `components/analytics/MetaPixel.tsx`: `<Script id="meta-pixel" strategy="afterInteractive">` after the session
  loads; Search (inside `<Suspense>`); Contact + admin-link click listener; reload safety net. Nothing on `/admin`.
- `app/layout.tsx`: `<MetaPixel />` inside the session provider; `<noscript>` image in `<body>`.
- Events wired in: `ProductDetailClient`, `KitDetailClient` (ViewContent), `Buttons.tsx` (AddToCart,
  AddToWishlist), `useAddKit` (AddToCart for kits), `CheckoutClient` (InitiateCheckout, AddPaymentInfo, Purchase for
  COD, bank transfer and XPay), `register/page.tsx` (CompleteRegistration), `BulkOrderForm` (Lead).
- `lib/csp.ts`: `https://connect.facebook.net` in `script-src`, `https://www.facebook.com` in `connect-src`;
  `tests/unit/xpay-csp.test.ts` updated (2 pinned strings) + 1 new case.
- `isAdminPath` moved from `components/HideOnAdmin.tsx` to `lib/adminAccess.ts` (re-exported, no behaviour change).
- `.env.example`: `NEXT_PUBLIC_META_PIXEL_ID` documented.
- Build check: every page that was static stays static (`/`, `/checkout`, `/cart`, … still `○`), so the
  `useSearchParams` in the Search tracker did not turn the site dynamic.
- Served page checked with `curl` on the local production build: the `<noscript>` image carries the right ID and the
  CSP header lists both Meta hosts.

## Phase 1 — browser pass and changes (2026-12-20)
- First browser run: no event reached the (local) Meta endpoint at all. Cause: Meta's script sends nothing from an
  automated-looking browser (HeadlessChrome user agent / `navigator.webdriver`). Test setup fixed, not app code.
- Second run: PageViews after in-app page changes were missing. Cause: `fbq.disablePushState = true` makes the Pixel
  drop every PageView after the first, and the flag is read only once. **D4 revised**: Meta's history tracking stays on;
  `/admin` is kept out by never letting the Pixel run there (fresh page loads for admin links and the login redirect,
  reload safety net). New: `mustLoadFully` / `pushLeavingPixel` in `lib/metaPixel.ts`, used by `login/page.tsx` and
  `auth/google/callback/page.tsx`; `PixelClicks` in `MetaPixel.tsx`.
- Purchase `order_id` is now the customer's order number (IBD-…); the eventID keeps the internal number for phase 2.
- Final run 24/24. The local `.next` was rebuilt **without** the Pixel ID afterwards, so a local `npm start` sends
  nothing to Meta.

## Private addresses, D10 (2026-12-25)
Found while discussing the staff review links (074): on the live site the Pixel sent Meta the full address of the review,
password reset, email confirmation and saved-checkout pages, code included. Shown locally with a made-up code.
- New `lib/privateAddress.ts` (`hasPrivateAddress`); `isPixelFree` in `lib/metaPixel.ts`, used by `trackPixel` and
  `mustLoadFully` (now both directions).
- `MetaPixel.tsx`: the loader reads path and query, stays off after a private address was seen in the same loaded page,
  and sets the referrer rule there.
- `reset-password/page.tsx` and `AccountShell.tsx` ("resume checkout") go through `pushLeavingPixel`.
- Not run in a browser: "resume checkout" from the account page (needs a signed-in customer with a saved checkout); the
  helper it uses is unit-tested.
