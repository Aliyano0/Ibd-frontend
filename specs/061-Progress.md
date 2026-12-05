# Spec 061 progress

## Phase 1: the reported error on `/admin/orders` (2026-12-05) ✅
- §2 built, tests in `tests/unit/admin-order-actions.test.tsx` (both fail on the old page). Test cases §1.
- Branch `fix/customer-flow-errors` from `main`. Not pushed or deployed.

## Phase 2: failed refresh and customer flows (2026-12-05) ✅
- §3 and §4 built. New: `app/error.tsx`, `checkout/hooks/useGuestCsrfToken.ts`.
- Format, lint (0), typecheck, 87 files / 970 tests, build, browser runs. Test cases §2, §3.
- Not pushed or deployed. Storefront only; it does not wait for a backend release.
- Overlaps the unfinished `fix/open-faults` work in checkout files.

## Phase 3: Place Order wording and the other admin screens (2026-12-05) ✅
- §5, §6 built. New: `lib/noAnswer.ts`, `tests/unit/admin-request-failures.test.tsx`.
- Format, lint (0), typecheck, 88 files / 981 tests, build, browser runs. Test cases §4, §5.
- Committed on `fix/customer-flow-errors`.

## Merged into `main` with spec 055's open faults (2026-12-05) ✅
- `fix/customer-flow-errors` first, then `fix/open-faults`. One conflict, in `useDraftOrder.ts`: both sets of restore
  states kept, and both restore effects now end in `failed` ("We could not restore your checkout", Try again).
- Format, lint (0), typecheck, 90 files / 1010 tests, build, browser runs on the merged build. Test cases §6.
- Local `main` only: **not pushed or deployed.** The saved-checkout changes need the backend (spec 058) first.

## Phase 4: the restore message on the guest/login fork (2026-12-05) ✅
- §7. Format, lint (0), typecheck, 91 files / 1013 tests, builds and browser runs with the gate on and off. Test
  cases §7. Branch `fix/restore-error-before-gate`.

## Released (2026-12-05, owner: "merge then deploy")
- Backend `e76d0bf`: CI green, "Deploy production" run 47545771507 (no pending migration), Space running it,
  `/api/v1/health` and `/health/db` 200.
- Storefront `260be56`: CI green, Vercel deployment completed. Read-only live checks: home, products, a product, cart,
  checkout and login 200; `/admin/orders` signed out goes to login; the new checkout messages are in the live scripts;
  the footer lists cash on delivery and bank transfer only.
- Not checked live: anything needing a login or an order (admin screens, saved checkout links, price refresh after a
  change on Vercel). Go back to: backend `79a5f13`, storefront `dedd047`.
