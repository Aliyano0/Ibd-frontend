# 050 — Test cases: security hardening (storefront)

Spec: [050-security-hardening.md](./050-security-hardening.md) · Backend: `ibd-backend/specs/053-api-security-hardening-TEST-CASES.md`

Nothing was run against GitHub, dev or production. Merging the storefront's `main` deploys it, so that remains an
owner step with a fresh go-ahead.

## Phase 1: revoked and changed logins (2026-11-30)
| Suite / check | Covers |
|---|---|
| `tests/unit/session-revoked.test.ts` (11) | `TOKEN_REVOKED`, `SessionRevoked` and `RefreshAccessTokenError` end the session; expired/unauthorised/validation codes do not; the login URL shows one message and keeps the return address, and never sends `/login` back to itself |
| `auth.config.ts` | A 401 `TOKEN_REVOKED` from `/auth/refresh` sets `SessionRevoked`; other refresh failures keep `RefreshAccessTokenError`; a 429 login carries `details.retryAfter` out of `authorize` |
| `components/SessionErrorHandler.tsx` | Signs out once (ref guard), only when authenticated, only off the login page |
| `lib/api-client.ts` | A revoked session in the Auth.js session throws `TOKEN_REVOKED`; a backend `TOKEN_REVOKED` clears the cookie inside a server action, and is harmless in a read-only render |
| `useOrderSubmission.ts` | A checkout that gets `TOKEN_REVOKED` shows the session-ended message, keeps the cart and cannot be saved as a guest (`guestEmail` is only sent when `isAuthenticated` is false) |
| `app/(protected)/user/_tabs/AccountShell.tsx` | A successful password change signs out to `/login?error=PasswordChanged`; the login page shows the "every device was signed out" banner |

## Phase 2: limit messages (2026-11-30)
| Suite / check | Covers |
|---|---|
| `getRateLimitMessage` (`lib/errors.ts`) | Already covered by the shared error helpers; renders `in a minute`, `in X minutes`, `in about an hour`, `tomorrow` |
| Login page | 429 from `POST /auth/login` shows the wait window instead of "invalid email or password" |
| Forgot/reset password | 429 shows the wait window; other errors keep their message |
| Verify email | 429 on verification and on resend shows the wait window |
| Change password (account settings) | 429 shows the wait window |
| Saved-checkout resume (`useDraftOrder`) | A 30/15-min limit on the draft read shows the wait window in the banner |

## Phase 3: one order per checkout (2026-11-30)
| Suite | Covers |
|---|---|
| `tests/unit/checkout-idempotency.test.ts` (9) | Stable fingerprint regardless of key order, array order kept, `undefined` dropped; the same key is reused across calls (a reload) and for identical contents; a changed order or a cleared attempt makes a new key; corrupted or absent storage is handled |
| `app/actions/orders.ts` | `Idempotency-Key` forwarded as a header when a key is present, absent otherwise |
| `useOrderSubmission.ts` | `ORDER_IN_PROGRESS` retried twice with the **same** key before the "still processing" message; a successful order clears the key; `IDEMPOTENCY_MISMATCH` gets its own message |

| Check | Result |
|---|---|
| New tests | 20 cases, all passing |
| Whole suite | 38 files, **473 tests passed** |
| `format:check`, `typecheck`, `npm run build` | Pass |
| `lint:ci` | 0 errors, 440 warnings (cap 440, unchanged) |

## Browser checks still to do
- 375px first, then tablet and desktop: login with a rate-limit banner, password change, each protected form.
- Double-click "Place order" on a slow network: one order, one email, and the second click either replays or receives
  `ORDER_IN_PROGRESS` without a second basket deduction.
- Reload during checkout, then place: the same key is reused; edit the cart, then place: a new key is used.
- Check the browser console for CSP violations when the bot-check phase (deferred) is implemented.

## Deferred phases
- Phase 4 (bot check) and phase 5 (refresh proof): owner decision 6 of backend spec 053. No code, no tests.
