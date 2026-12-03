# 053 — Progress: reviews on the storefront: show, write by link, approve

Spec: [053-review-links.md](./053-review-links.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-28 | |
| 1. Moderation and product page | §2, §4 | ✅ done | 2026-12-02 | `/admin/reviews` admin-only tabs + Approve/Reject + menu waiting count + dashboard link; real approved reviews + star breakdown + load more + display name; `aggregateRating` only with real reviews; `catalog` cache invalidation. |
| 2. Review page | §3 | ✅ done | 2026-12-02 | `/review/[token]` signed-out dynamic page, keyboard-friendly forms, one per product, invalid-link state, **no approval/moderation wording**, `noindex`, `Referrer-Policy: no-referrer`, no cache, robots disallow, Sentry token scrub, Server Actions. |
| 3. Browser checks and test cases | §6 | ✅ done (browser pass 2026-12-03, spec 056) | 2026-12-02 | 43 files / 514 tests; gates pass; TEST-CASES written. Real browser pass at 375/768/1440 done 2026-12-03 (spec 056 §1): link page, submit, PENDING + verified purchase, no second review, tampered link, admin approve, Reviews tab, JSON-LD rating. |
| 4. Rollout | Owner, after the backend | ⬜ not started | | |
