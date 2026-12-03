# 056 — Test cases: full-app test campaign (storefront)

Run 2026-12-03, production build, signing enforced. ✅ pass · 🔧 failed, fixed and re-verified · ⚠ owner decision.

| # | Case | Widths | Result |
|---|---|---|---|
| E2E-1 | Home, listing, Casio brand filter shows only Casio, product page with Product JSON-LD price, no sideways scroll | 375, 768, 1440 | ✅ |
| E2E-2 | Guest cart → COD checkout → order number → track order; review total = stored total | 375, 1440 | ✅ |
| E2E-3 | Customer server cart → COD checkout → account order list | 375 | ✅ |
| E2E-4 | Admin moves orders to PROCESSING, SHIPPED (with courier), DELIVERED; DB status follows each step | 1440 | ✅ |
| E2E-5 | Account order view and guest track order show courier name, number and a safe "Track parcel" link | 375 | ✅ |
| E2E-6 | DELIVERED schedules one review invite; review link page at 3 widths; submit; PENDING + verified; no second review; tampered link refused generically | 375, 768, 1440 | ✅ |
| E2E-7 | Admin approves; Reviews tab shows the review; JSON-LD `aggregateRating` | 375, 1440 | ✅ |
| E2E-8 | Rating line says "1 review" | 375 | 🔧 F-05 |
| E2E-9 | Review page has a single `<main>` | 375 | 🔧 F-06 |
| E2E-10 | 15 admin and 8 account pages: on page, no sideways scroll, named buttons, no console errors | 375, 768, 1440 | ✅ |
| E2E-11 | Customer cannot open `/admin/*` | 375, 768, 1440 | ✅ |
| E2E-12 | Register: weak password refused; success → unverified + "Check your email"; duplicate makes no second account | 375 | ✅ |
| E2E-13 | Wrong password → "Invalid email or password"; forgot password identical for known/unknown email | 375 | ✅ |
| E2E-14 | Product edit opens with the saved "locally manufactured" flag and keeps it after Save | 1440 | 🔧 F-01 |
| SEC-1 | Sign-in with `callbackUrl` = `https://evil…` or `//evil…` stays on our site; `/user/orders` still works | 375 | 🔧 F-03 |
| SEC-2 | Review text with `<img onerror>`, `<script>`, `<svg onload>` shows as text, nothing runs | 1440 | ✅ |
| SEC-3 | CSP enforced, no `unsafe-eval`; framing denied; nosniff; referrer policy | — | ✅ |
| SEC-4 | No `X-Powered-By` | — | 🔧 F-07 |
| SEC-5 | Session cookie HttpOnly + SameSite=Lax; no token in page-readable storage | 1440 | ✅ |
| SEC-6 | Searches with `'`, `"`, `&`, `( )`, Urdu pass the signature check | 1440 | ✅ |
| CH-1 | API down: `/products` lists cached items, add to cart says "Unable to verify stock. Please try again.", track order says "Network error occurred" | 375 | ✅ |
| PERF-1 | Phone CLS ≤ 0.1 on every page | 375 | 🔧 D-06 (`/cart` 0.168 → no shift ≥ 0.01) |
| E2E-15 | Register with "عائشہ خان" and "Fatima-Tuz-Zahra" succeeds; `mKyQccotXbofaweNh` gets "Please provide a valid name" | 375 | 🔧 D-01 |
| E2E-16 | `/login?error=oauth_state` explains the refused Google sign-in | 375 | 🔧 D-04 |
