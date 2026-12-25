# 072 — Progress: less server work per visit

Spec: [072-server-work-per-visit.md](./072-server-work-per-visit.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Measure | Proxy and function runs per visit | ✅ done | 2026-12-21 | Homepage: 31 and 16 |
| 2. Proxy | Matcher narrowed, headers in the config | ✅ built | 2026-12-21 | §4.1 |
| 3. Cached lists | Shop, collections, categories, brands | ✅ built | 2026-12-21 | §4.2, §4.3 |
| 4. Menus | Preload on hover | ✅ built | 2026-12-21 | §4.4 |
| 5. Checks | Unit, build, browser, roles, price change, API down | ✅ done | 2026-12-21 | Test cases |
| 5b. Sign-in check | Once per page load | ✅ built | 2026-12-22 | §4.5, branch `fix/session-check-once` |
| 5c. No usable storage | `lib/browserStorage.ts` | ✅ built | 2026-12-25 | §4.6, branch `fix/browser-storage-unavailable`, not released |
| 5d. Guest password | `lib/savedCheckoutForm.ts` | ✅ built | 2026-12-25 | §4.7, same branch. |
| 5e. Tokens on the server | `authWithToken`, `lib/googleExchange.ts` | ✅ built | 2026-12-25 | §4.8, branch `fix/access-token-server-only`, not released |
| 5f. Logout | `lib/endBackendSession.ts`, dashboard list | ✅ built | 2026-12-25 | §4.9, same branch as 5e, with backend spec 071 |
| 5g. New refresh token on use | `handlers` in `auth.ts` | ✅ built | 2026-12-25 | §4.10, branch `feat/refresh-token-rotation`, with backend spec 071 §3 |
| 5h. Cart and checkout checks | §4.11 to §4.14, item count | ✅ built | 2026-12-25 | Branch `fix/product-without-description`, with backend spec 071 §5; 1,560 tests |
| 6. Preview on Vercel | One preview deployment before production | ⬜ | | The rewrites and cache were only tested on `next start`. Vercel refused the preview on 2026-12-21: account blocked |
| 7. Release and watch | Vercel usage for some days | ⬜ owner | | Deploy the API half (backend 070) too |
| 8. Release of 5b to 5h | With backend 071 | ✅ live | 2026-12-25 | `73ca1b5` on Vercel, checked read-only at 375 and 1440 px. Left: CK-10 |
| 9. Staying signed in | §4.15, with backend 071 §6 | ✅ built | 2026-12-25 | Branch `fix/stay-signed-in`, not released |
