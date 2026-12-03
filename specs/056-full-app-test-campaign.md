# 056 — Full-app test campaign: storefront (2026-12-03)

**Combined report, environment, load, security and chaos:** `ibd-backend/specs/059-full-app-test-campaign.md`.
This file holds the storefront side: browser journeys, Core Web Vitals and the storefront fixes.
**Test cases:** [056-full-app-test-campaign-TEST-CASES.md](./056-full-app-test-campaign-TEST-CASES.md) · **Progress:** [056-Progress.md](./056-Progress.md)

The storefront ran as a production build (`next start`, :3100) against the local API with request signing
**enforced**. Every journey passed with zero refused signatures, zero console errors, zero failed calls (other than
Vercel Speed Insights, which exists only on Vercel) and zero browser calls straight to the API.

## 1. Journeys (real Chromium, 375 / 768 / 1440 px)

| Journey | Result |
|---|---|
| Guest: home → listing → brand filter (Casio only) → product page (JSON-LD price) → cart → COD checkout → success → track order | ✅ 3 widths; review-step total Rs. 960 = stored order |
| Customer: sign in → server cart → COD checkout → account order list | ✅ |
| Admin: review invites on → order PROCESSING → SHIPPED with courier name, number, link → DELIVERED | ✅ shipment row stored |
| Customer and guest see the courier (FE 052 pending check) | ✅ at 375: courier, number, "Track parcel" https link, new tab, `noopener noreferrer`; guest track order shows DELIVERED + courier |
| Review link (FE 053 pending check): invite scheduled on DELIVERED → `/review/<token>` at 3 widths → submit → stored PENDING + verified purchase → second try refused → tampered token generic message → admin approves → Reviews tab shows title, text, name, "verified" at 375 and 1440 → JSON-LD `aggregateRating` | ✅ |
| Every admin page (15) and account page (8) at 3 widths: stays on page, no sideways scroll, every button named | ✅ 132/135 (the 3 are `/checkout` with an empty cart returning to `/cart`, by design); customer blocked from `/admin` |
| Auth: weak password refused, register → unverified USER + "Check your email", duplicate email no second account, wrong password generic error, forgot password same answer | ✅ (the bot name filter is backend D-01) |
| Searches with `'`, `"`, `&`, `( )` and Urdu through the storefront | ✅ signed correctly in enforce mode |
| Stored XSS in a review (`<img onerror>`, `<script>`, `<svg onload>`) | ✅ shown as text, nothing ran |
| Sign-in with off-site `callbackUrl` | 🔧 F-03 (was redirected to the other site) |
| Product edit keeps "locally manufactured" | 🔧 F-01 (was cleared on every save) |

## 2. Fixes in this repo

| ID | Fix | Files | Test |
|---|---|---|---|
| F-01 | Edit form reads the API's `locallyManufactured` (old name accepted); `Product` type corrected | `lib/adminProductForm.ts`, `app/admin/products/[id]/page.tsx`, `types/api.ts`, `tests/utils.tsx` | `tests/unit/admin-product-form.test.ts` + browser (opens ticked, DB still true after Save) |
| F-03 | Sign-in return address limited to same-site paths (login page and Google callback) | `lib/safeRedirect.ts`, `app/(protected)/login/page.tsx`, `app/auth/google/callback/page.tsx` | `tests/unit/safe-redirect.test.ts` (12 cases) + browser |
| F-05 | "1 review" / "N reviews" | `app/product/[slug]/ProductDetailClient.tsx` | browser |
| F-06 | Review page uses `div`, the layout already has `<main>` | `app/review/[token]/ReviewPageClient.tsx` | browser: one `main` |
| F-07 | No `X-Powered-By` header | `next.config.ts` | `curl -I` |

After the fixes: 66 files / 796 tests, typecheck clean, lint 436/440, Prettier clean, production build passes.

## 3. Security headers (production build)

CSP enforced (`script-src 'self' 'unsafe-inline' https://js.xstak.com`, no `unsafe-eval`), `X-Frame-Options: DENY`,
`nosniff`, `strict-origin-when-cross-origin`. Session cookie `ibd.session-token` is HttpOnly + SameSite=Lax; no token
readable from page JavaScript. `X-Powered-By` removed (F-07).

## 4. Core Web Vitals (headless Chromium; phone = 375 px, 4× CPU slowdown, 1.6 Mbps / 150 ms)

| Page | Phone LCP | Phone CLS | Phone TBT | Desktop LCP | JS (compressed) |
|---|---|---|---|---|---|
| `/` | 2.5 s | 0.023 | 1.17 s | 0.18 s | 318 KB |
| `/products` | 5.5 s* | 0 | 1.20 s | 0.19 s | 329 KB |
| `/product/<slug>` | 4.9 s | 0 | 0.87 s | 0.86 s | 329 KB |
| `/cart` | 3.7 s | **0.168** | 0.99 s | 0.46 s | 327 KB |
| `/track-order` | 4.1 s | 0 | 0.85 s | 0.36 s | 327 KB |
| `/login` | 0.9 s | 0 | 0.76 s | 0.09 s | 327 KB |

\* 1.1 s on a second run; the listing's first paint depends on client-rendered cards.
TTFB was 13–125 ms everywhere. Desktop is good on every page.

Findings (backend D-06, no change made):
- `/cart` (phone): the cart body renders on the client at ~3.6 s and pushes the footer down (CLS 0.168 > 0.1). Reserve its height while loading.
- `/track-order`: the form's helper text appears only after JavaScript runs (LCP 4.1 s on a slow phone).
- Product page: LCP is the main photo (already eager + high priority); the time is image bytes on a slow link. Vercel's image CDN serves smaller AVIF/WebP than the local optimiser.
- About 320 KB of JavaScript on every page, `/login` included; ~0.8–1.2 s main-thread blocking on a slow phone.
- `/products` is rendered per request: 26 req/s at 50 users on one local process (home and product pages are cached: 120–140 req/s).

## 4.1 Owner decisions applied (2026-12-03)

The owner asked for D-01, D-02, D-04 and D-05 to D-08 to be fixed; D-03 (account discovery) stays open because almost all customers use guest checkout (policy recommended in backend spec 059 §5.2, including one wording change on the resend-verification screen). Storefront part:

| ID | Change | Proof |
|---|---|---|
| D-04 | Login page shows "We couldn't confirm your Google sign-in. Please try again." for `?error=oauth_state` (the backend's refused callback) and "Google sign-in was cancelled." for the existing `?error=oauth_denied`, which never had a message | Browser at 375 |
| D-05 | `cross-spawn` 7.0.6 → 7.1.2 in `package-lock.json` | `npm audit`: 0 vulnerabilities |
| D-06 | Empty cart is `min-h-screen` like its loading skeleton | Phone CLS 0.168 → no shift ≥ 0.01 |
| D-07 | `types/api.ts` matches the API (see backend §5.1); `useDraftOrder.ts`, `app/actions/auth.ts`, `components/AuthSync.tsx` adjusted | Contract check 0 mismatches over 39 real answers; typecheck clean; 796 tests |
| D-01 | Backend only; verified through `/register` here ("عائشہ خان", "Fatima-Tuz-Zahra" accepted, `mKyQccotXbofaweNh` refused) | Browser at 375 |

Regression after these changes: guest journey at 375 (15/15), lint 436/440, Prettier clean, production build passes.

## 5. Pending browser checks closed

- **FE 052** (courier tracking) "browser check at 375 px pending": done, §1.
- **FE 053** (review links) "real 375/tablet/desktop browser pass pending": done, §1.
