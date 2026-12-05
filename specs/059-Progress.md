# 059 — Progress: email theme contract

Spec: [059-email-theme-contract.md](./059-email-theme-contract.md) · Backend: `ibd-backend/specs/062-Progress.md`

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Contract test | Copy of the theme, test | ✅ done | 2026-12-05 | 15 cases; branch `feat/email-rework`, not merged or pushed |

2026-12-05: `#contact` section id on the About page and the email link test (backend 062 phase 3). Not pushed.

2026-12-05: `?order=` on the admin order list and a redirect from the old per-order address (backend 062 phase 4). Built and browser-checked locally. Not pushed.

2026-12-05: no receipt upload on the tracking page for shop-taken orders, support address fixed (backend 062 §10). Built and browser-checked locally. Not pushed. A separate email logo picture was added and then removed at the owner's choice; the release order stays backend first.

2026-12-05: **released**. Pushed to `main` after the backend deploy (`dedd047`); Vercel and CI green. Live, read-only: `/admin/orders/<id>` redirects to `?order=`, `/admin/orders/new` does not, the About contact section is there.
