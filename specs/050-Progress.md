# 050 — Progress: security hardening (storefront)

Spec: [050-security-hardening.md](./050-security-hardening.md)
Test cases: [050-security-hardening-TEST-CASES.md](./050-security-hardening-TEST-CASES.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-30 | Backend 053 §1 decisions inherited; phases 4 and 5 deferred |
| 1. Sign-out handling | §1 | ✅ done | 2026-11-30 | `TOKEN_REVOKED` / failed refresh → one sign-out with a return address; password change signs out every device |
| 2. Limit messages | §2 | ✅ done | 2026-11-30 | Login, forgot/reset password, verify/resend, change password and saved-checkout read show `details.retryAfter` |
| 3. One order per checkout | §3 | ✅ done | 2026-11-30 | One UUID per attempt in session storage, forwarded by `placeOrder`, retried on `ORDER_IN_PROGRESS` |
| 4. Bot check | §4 | ⏸ deferred | | Owner decision 6: no Turnstile site/secret keys yet; implement when the owner creates them |
| 5. Refresh proof | §5 | ⏸ deferred | | Owner decision 6: backend refresh rotation deferred until every refresh path is proven to save the cookie |
| 6. Rollout | Owner, after the backend | ⬜ not started | | Owner will set `INTERNAL_API_SIGNATURE_MODE=enforce` before pushing |

## 2026-11-30
- Session started on `main` (clean). Frontend spec 050, backend spec 053 and both progress files read, along with
  `CLAUDE.md` and `AGENTS.md`. The backend's phases 1 and 2 were already committed on `feat/security-hardening`;
  its phase 3 was partly written (schema, migration, order-service hook and a DB test) but had no service.
- Backend phase 3 finished: `src/services/idempotency.service.ts`, controller header wiring, cleanup job entry,
  test updates and the rotation runbook (`specs/053-secret-rotation-runbook.md`). Local Docker Postgres `ibd-local-db`
  restarted and migration applied to `ibd_test` only. 81 suites / 1486 tests pass; format, typecheck, build and
  `lint:ci` pass (0 errors, 280 warnings, cap unchanged).
- Storefront phases 1–3 built on `main` in this session (no branch switch, no commit):
  - Revoked sessions: `lib/session-signout.ts` + `SessionErrorHandler` sign out once with a return address;
    `auth.config.ts` marks a revoked refresh as `SessionRevoked` and a 429 login carries its wait time in the
    `CredentialsSignin` code; `api-client.ts` clears the Auth.js cookie in a server action on `TOKEN_REVOKED`.
  - Checkout keeps the cart and never becomes a guest on `TOKEN_REVOKED`; a password change signs out locally and
    lands on `/login?error=PasswordChanged` with one message.
  - `details.retryAfter` is rendered by login, forgot password, reset password, verify/resend, change password and
    the saved-checkout resume banner.
  - Idempotency: `lib/checkout-idempotency.ts` fingerprints the order, keeps one UUID in session storage per attempt,
    replaces it when the order changes, and clears it after a placed order. `placeOrder` forwards `Idempotency-Key`;
    `ORDER_IN_PROGRESS` is retried twice with the same key before showing a message.
- New tests: `tests/unit/checkout-idempotency.test.ts` (9) and `tests/unit/session-revoked.test.ts` (11). Whole suite:
  38 files / 473 tests pass; format, typecheck, build and `lint:ci` pass (0 errors, 440 warnings, cap unchanged).
- Required-key decision (2026-11-30, backend spec 053 §1 #9): the storefront's checkout action always sends a key, and
  the admin order form in spec 051 will too. Backend deploys first, then the single Vercel frontend.
- No push, merge or deploy. Browser checks for the 375px screens and the double-click/slow-network cases remain an
  owner step (see the test cases file).

## Optimization review (2026-11-30)
- The idempotency helpers were pulled out of the checkout hook into `lib/checkout-idempotency.ts` so the rules are
  unit-testable and the hook holds no storage logic. `session-signout.ts` does the same for the one sign-out path.
- Revoked-session handling is centralised: `isRevokedSession` decides, `SessionErrorHandler` acts once, and the
  checkout only adds the "keep the cart, never guest" rule. No polling loops were added.
- Rate-limit errors reuse the existing `getRateLimitMessage` helper instead of adding per-form parsing; the server
  actions now keep `error.details` rather than throwing it away, which is what makes that possible.
- Left alone deliberately: `createOrder`'s per-item stock/price lookups are an N+1 on the backend, but they are inside
  the order transaction and changing them is outside these two specs. The daily cleanup and the in-memory rate limits
  are unchanged; a shared store is out of scope (backend spec 053 §12).
