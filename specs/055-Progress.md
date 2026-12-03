# 055 — Progress: storefront lint warnings cleanup

Spec: [055-lint-cleanup.md](./055-lint-cleanup.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-28 | |
| 1. Unused values | All | ✅ done | 2026-12-03 | 436 → 368, limit 368 |
| 2. Types in actions and lib | `any` | ⬜ not started | | |
| 3. Types in screens and tests | `any` | ⬜ not started | | |
| 4. React Hooks rules | Screen by screen | ⬜ not started | | |

2026-12-03: branch `chore/lint-cleanup` cut from `main`; recount 436 warnings; owner decisions recorded in the spec. No code changed yet; phase 1 is next.

### Phase 1 (2026-12-03)
- Unused imports, variables, caught errors and the commented-out team section removed. An unused image helper in
  `lib/performance.ts` deleted (no caller anywhere).
- Checked for missing features: the cart's API calls are made by the cart page and `AuthSync`.
- Found, not changed: three states were set but never shown, now removed. The header search shows "No results found"
  while it is still searching; the variant image list and the image drag have no loading or drag preview.
- Checks: format, lint (368), typecheck, 796/796 tests, build.
