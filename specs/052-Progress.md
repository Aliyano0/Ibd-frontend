# 052 — Progress: courier tracking (storefront and admin)

Spec: [052-courier-tracking.md](./052-courier-tracking.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-28 | |
| 1. Admin panel | §1 | ✅ done | 2026-12-01 | `CourierPanel` + shared `CourierFields`, saved through Server Actions (edit / re-send / name datalist); the SHIPPED step offers the same fields and uses identical validation. Admin list state refreshed from the returned order. `typecheck`, `test`, `format:check`, `lint:ci` (440 warnings, limit 440), `build` pass. |
| 2. Customer views and checks | §2, §3 | ✅ done | 2026-12-01 | `ShipmentDetails` on track-order and both account order views: courier, copyable number, https-only Track parcel link (`noopener noreferrer`, new tab), nothing without a shipment, `min-w-0`/`break-all` for long numbers. 507 frontend tests pass (incl. new validation + display suites); gates pass. Browser check at 375px done 2026-12-03 in the full-app test campaign (spec 056 §1): courier, number, https Track parcel link with `noopener noreferrer`, no sideways scroll. |
| 3. Rollout | Owner, after the backend | ⬜ not started | | |
