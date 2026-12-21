# 072 — Progress: less server work per visit

Spec: [072-server-work-per-visit.md](./072-server-work-per-visit.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Measure | Proxy and function runs per visit | ✅ done | 2026-12-21 | Homepage: 31 and 16 |
| 2. Proxy | Matcher narrowed, headers in the config | ✅ built | 2026-12-21 | §4.1 |
| 3. Cached lists | Shop, collections, categories, brands | ✅ built | 2026-12-21 | §4.2, §4.3 |
| 4. Menus | Preload on hover | ✅ built | 2026-12-21 | §4.4 |
| 5. Checks | Unit, build, browser, roles, price change, API down | ✅ done | 2026-12-21 | Test cases |
| 6. Preview on Vercel | One preview deployment before production | ⬜ | | The rewrites and cache were only tested on `next start` |
| 7. Release and watch | Vercel usage for some days | ⬜ owner | | Deploy the API half (backend 070) too |
