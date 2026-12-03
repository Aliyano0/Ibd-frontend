# 056 — Progress: full-app test campaign (storefront)

Spec: [056-full-app-test-campaign.md](./056-full-app-test-campaign.md) · Combined: `ibd-backend/specs/059-Progress.md`

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Unit + gates | vitest, typecheck, lint, format, build | ✅ done | 2026-12-03 | 64 files / 781 tests, coverage lines 65.5 % |
| 2. Browser journeys | Guest, customer, admin, review link, auth, page sweep, 3 widths | ✅ done | 2026-12-03 | Closes FE 052 and FE 053 pending browser checks |
| 3. Performance | Core Web Vitals phone + desktop, attribution | ✅ done | 2026-12-03 | `/cart` CLS 0.168 (owner decision) |
| 4. Security (browser) | Headers, XSS, cookie, open redirect | ✅ done | 2026-12-03 | F-03 found |
| 5. Fixes | F-01, F-03, F-05, F-06, F-07 | ✅ done | 2026-12-03 | 66 files / 796 tests, gates green, each fix re-verified in the browser |
| 6. Owner decisions | D-04, D-05, D-06, D-07 (storefront parts) | ✅ done | 2026-12-03 | Spec §4.1; D-03 open (owner: almost all customers use guest checkout), see backend 059 §5.2 |
