# 047 — Progress: Vercel usage and storefront caching

Spec: [047-vercel-usage-and-storefront-caching.md](./047-vercel-usage-and-storefront-caching.md) · Backend: `ibd-backend/specs/050-Progress.md`

| Phase | Scope | Status |
|---|---|---|
| 1 | Tags, lifetimes, `cachedFetch`; public server-action reads cached and tagged | ✅ 2026-11-08 |
| 2 | Invalidation in `apiClient` + both image uploads | ✅ 2026-11-08 |
| 3 | Product page ISR (24 h), server-loaded variants, never-cache-a-false-404 | ✅ 2026-11-08 |
| 4 | Category tree (permanent) and store settings loaded in the root layout; Header, `useStoreSettings`, `/products` use them | ✅ 2026-11-08 |
| 5 | Refresh intervals (homepage / FAQ / shipping → 1 h; layout data long-lived) | ✅ 2026-11-08 |
| 6 | Hover-only prefetch on product cards | ✅ 2026-11-08 |
| 7 | Tests, production build, browser check | ✅ 2026-11-08 — see test cases; the browser check found `/products` sending its request 3× → fixed (spec §4.5) |
| 8 | Deploy and watch Vercel usage + Neon for 24–48 h | ✅ deployed 2026-11-29 with the spec 048/049 releases; ⏳ owner watch remains — backend 050 is live (`X-Cache`, `imageCount`) and the storefront is on Vercel |
| 9 | `proxy.ts` reads the session only on login/register/user/admin | ✅ 2026-11-09 |
| 10 | Variant photos: shown in the gallery, loaded with the page, never fetched when a variant has none | ✅ 2026-11-09 |

## 2026-11-08
- Owner decisions recorded (spec §3): product pages 24 h, category tree permanent, `/products` option 2a, intervals, hover prefetch, backend cache, bots left alone.
- All phases implemented in one pass; backend spec 050 implemented alongside.
- **Before deploy:** deploy backend 050 too. The frontend cuts calls to the API, the backend stops the remaining ones reaching Neon.

## 2026-11-09
- Phases 1–7 committed (`f7cd2f1` code, `2ed5381` docs).
- Phase 9: proxy reads the session only where a redirect depends on it.
- Phase 10: the product page never displayed the variant images it fetched; owner chose to show them (option 2). Backend adds `imageCount`; photos load with the page only for variants that have some.
- Browser check used one temporary photo row on the dev Whiteboard 2x3 variant; removed afterwards. Full vitest: 287 pass / the same 11 pre-existing failures.
