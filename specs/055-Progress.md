# 055 — Progress: storefront lint warnings cleanup

Spec: [055-lint-cleanup.md](./055-lint-cleanup.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-28 | |
| 1. Unused values | All | ✅ done | 2026-12-03 | 436 → 368, limit 368 |
| 2. Types in actions and lib | `any` | ✅ done | 2026-12-03 | 368 → 198, limit 198 |
| 3. Types in screens and tests | `any` | ✅ done | 2026-12-03 | 198 → 73, limit 73; no `any` left |
| 4. React Hooks rules | Screen by screen | ✅ done | 2026-12-03 | 73 → 0, limit 0 |
| 5. Rules as errors | Proposal | ⏸ owner decision | | Not applied |

2026-12-03: branch `chore/lint-cleanup` cut from `main`; recount 436 warnings; owner decisions recorded in the spec. No code changed yet; phase 1 is next.

### Phase 1 (2026-12-03)
- Unused imports, variables, caught errors and the commented-out team section removed. An unused image helper in
  `lib/performance.ts` deleted (no caller anywhere).
- Checked for missing features: the cart's API calls are made by the cart page and `AuthSync`.
- Found, not changed: three states were set but never shown, now removed. The header search shows "No results found"
  while it is still searching; the variant image list and the image drag have no loading or drag preview.
- Checks: format, lint (368), typecheck, 796/796 tests, build.

### Phase 2 (2026-12-03)
- Server actions: caught errors are `unknown`; the few fields read off them go through `thrownFields` (`lib/errors.ts`).
- Real types for admin product and category writes (`ProductWriteInput`, `CategoryWriteInput`) and their answers;
  `ApiResponse` now defaults to `unknown`, and error `details` are `unknown`. `lib/performance.ts` generics typed.
- One disable with its reason in `lib/api-client.ts`: the signed-out redirect is a full page load on purpose.
- Noted: nothing imports `lib/performance.ts`; typed, not deleted.
- Checks: format, lint (198), typecheck, 796/796 tests, build.

### Phase 3 (2026-12-03)
- Screens, hooks and components: caught errors are `unknown`; field handlers, variant attributes, addresses and the
  token refresh are typed. `BulkVariantInput` added to `types/api.ts`.
- Tests: typed mocks; globals are replaced with `vi.stubGlobal`.
- Checks: format, lint (73), typecheck, 796/796 tests, build.

### Phase 4 (2026-12-03)
- Pinning tests first (16, in `tests/unit/hooks-cleanup*.test.tsx`); they pass on the old code and the new.
- Rewritten, same behaviour: admin navigation is its own component and the drawer closes during render; "am I in the
  browser", window width and pointer type use `useSyncExternalStore` (new `hooks/useIsClient.ts`,
  `hooks/useIsNarrowerThan.ts`, existing `useMediaQuery`); forms reset during render (variant wizard, receipt
  re-upload, profile settings); short searches clear their results where the text changes; the verify-email failure
  for a missing token is derived; the cart's default delivery method uses the current value; functions are declared
  before the effects that call them.
- Kept, with a one-line disable giving the reason: loading on mount, browser-only storage and address reads, the
  hero's late slide mounting, and checkout, draft-order and XPay code. In checkout the only code moves are two
  declaration orders (saved addresses, delivery methods).
- `useXPayPayment`'s `resumeFromOrder` omits `orderNumber` from its dependencies. Left as is (payment code):
  `orderNumber` is only set together with `orderId`, which is listed.
- Found, not changed: `components/admin/ProductImageUpload.tsx`, `components/admin/VariantWizardModal.tsx`,
  `components/VariantSelector.tsx` and `components/product/VariantSelector.tsx` (only its tests import it) are used
  by no screen. From reading the code, `ProductImageUpload` would re-render without end if `existingImages` were left
  out.
- One commit per rewritten screen, comment-only changes together, checkout and payment last.
- Checks: format, lint (0), typecheck, 812/812 tests, build; browser journey before and after at 375px and 1440px
  ([test cases](./055-lint-cleanup-TEST-CASES.md)).

### Proposal: make the rules errors (owner decision)
With both counts at 0, delete `LEGACY_WARN` from `eslint.config.mjs` here and `eslint.config.*` in the backend, so the
listed rules fall back to errors (`no-unused-vars` becomes `"error"` with the same ignore patterns). `lint:ci` stays
at `--max-warnings 0`. One config commit per repo; no code change expected.
