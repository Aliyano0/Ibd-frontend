# 051 — Progress: manual orders (admin screen)

Spec: [051-manual-orders.md](./051-manual-orders.md) · Test cases: [051-manual-orders-TEST-CASES.md](./051-manual-orders-TEST-CASES.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-28 | Re-asked on 2026-12-01: delivery-fee override, staff name, hidden products (recorded in §0) |
| 1. Order form with COD | §1, §3 | ✅ done | 2026-12-01 | `/admin/orders/new` server page + `ManualOrderForm`/`ItemPicker`/`ManualOrderSummary`; `lib/manualOrder.ts` (totals, delivery rule, checks); `createManualOrder` server action with the required `Idempotency-Key`; `searchStaffCatalogue` (`includeInactive`); New order button; `/admin/orders/new` opened to moderators; a create clears the catalogue tag |
| 2. Bank transfer, list and details | §1, §2 | ✅ done | 2026-12-01 | Received → account required, order confirmed/paid by the server; not yet → awaits payment. Manual · channel badge, entered-by name, changed line prices and fee (`listUnitPrice`/`listShippingCost`), discount + reason. Payment verification shows MANUAL, Review Payment, "no receipt" copy, and no re-upload promise on reject |
| 3. Tests and browser checks | §4 | ✅ done | 2026-12-01 | `tests/unit/manualOrder.test.ts` (24), `adminAccess` and cache-invalidation cases updated. Frontend: **39 files / 497 tests pass**, typecheck, format, build pass, `lint:ci` 0 errors / 440 warnings (cap 440, unchanged). Backend partner: **85 suites / 1517 tests pass**, lint 0 err / 285 warn. Responsive layout built 375px-first (single column, cards, sticky total on desktop); a live browser pass needs the backend running and is listed as the remaining manual check |
| 4. Rollout | Owner, after the backend | ⬜ not started | | No commit, push, merge or deploy made |

## What to know for the next session
- The backend must be running on the same branch (`feat/manual-orders`) for the form to save; the create call is
  `POST /admin/orders` with `Idempotency-Key`.
- `getProductVariants(productId, { admin: true })` is how the picker shows hidden options; it needs a staff token,
  which the server action attaches.
- The mobile browser pass at 375px (admin and moderator, plus a customer turned away) is the only item not yet
  observed in a real browser; the layout is single-column there and nothing overflows horizontally by design.
