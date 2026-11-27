# 048 — Progress: production foundation and signed API calls

Spec: [048-production-foundation-and-signed-api-calls.md](./048-production-foundation-and-signed-api-calls.md) · Backend: `ibd-backend/specs/051-Progress.md`

| Phase | Scope | Status |
|---|---|---|
| 1 | Node 24, Next.js 16.4.6 and dependency updates | ✅ 2026-11-25 |
| 2 | ESLint 9 (cap 441 warnings) and Prettier | ✅ 2026-11-25 |
| 3 | CI and Dependabot | ✅ written 2026-11-25; passed on GitHub (commit `50aa500`) |
| 4 | Price formatting through `Intl.NumberFormat`; XPay "PKR" documented | ✅ 2026-11-25 (lakh); changed to thousands (`en-PK`) 2026-11-26 |
| 5 | Shared skeletons and route placeholders | ✅ 2026-11-25, checked in a browser |
| 6 | Signed backend calls | ✅ 2026-11-26, checked locally against an enforcing backend |
| 7 | Commit, push, set `INTERNAL_API_HMAC_SECRET` on Vercel, deploy | ⏳ pushed and secret set; the full release is planned for 2026-12-01 |
| 8 | Product structured data: end date removed, real delivery cost and days | ✅ 2026-11-26 |
| 9 | Sizes and colours enforced on every way into the cart (spec §7) | ✅ 2026-11-27, checked in a browser; deploy after the backend |
| 10 | Secret scan: merge commits are scanned and no longer fail the job | ✅ 2026-11-27, before the release merge |
| 11 | Guest orders send the chosen option (spec §8) | ✅ released 2026-11-27 on its own (`main` `72fe16a`, owner approved, no CI); on this branch as `edc5240`, pushed |
| 12 | GitHub CI for the latest commits | ⏳ not run: Actions limit used up (run 46017461790 for `1ee19bc` started no job). Last full pass: `50aa500`. Local 2026-11-27: 392 passed; format, types, build; lint 440 warnings. Vercel preview of `1ee19bc` built. A trial merge into `main` was clean and equal to this branch. Release steps: backend `specs/051-Progress.md` |

## Known gaps
- Quarantined in `vitest.config.mts`: `tests/integration/user-flows.test.tsx` (imports a removed component) and
  `tests/components/admin/VariantManagement.test.tsx` (expects inline messages; the screen uses toasts).
- On a Windows drive under WSL, the default worker count times out while starting. Run
  `npx vitest run --maxWorkers=2 --testTimeout=30000` there.
- 440 lint warnings are allowed for now.

## 2026-11-26
- Next's fetch cache key includes request headers: cached catalogue reads are signed without a timestamp, and public
  reads never call `headers()`. Route table identical with and without signing.
- Prettier changed quotes and wrapping; tests that read source text were made independent of both.
