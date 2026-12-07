# 064 — Test cases: Google sign-in one-time code (storefront)

Spec: [064-google-signin-handoff.md](./064-google-signin-handoff.md) · Backend cases: `ibd-backend/specs/065-google-signin-handoff-TEST-CASES.md`

Run on 2026-12-08, local only.

## 1. Automated (all pass) — `tests/unit/google-signin-handoff.test.tsx`

| # | Case |
|---|---|
| A1 | The action posts `{ code }` to `/auth/oauth/exchange` through `backendFetch` (no cache) and returns the tokens, user and return path |
| A2 | No code (null or empty): the backend is not called, the error text is returned |
| A3 | 401, 422, 429 and 500 answers read as "Authentication failed. Please try signing in again." |
| A4 | An answer without tokens, an empty answer, or a network failure reads the same |
| A5 | The page trades the code **once** even when the session finishes loading and `update` changes identity (checked by removing the guard: the test then fails with 3 calls) |
| A6 | The code is removed from the address bar; `returnTo` stays |
| A7 | A refused code shows "Authentication Error" with a Back to Login link and signs nobody in |
| A8 | An address without a code shows the error without calling the backend |
| A9 | A return path to another site (`//evil.example.test`) becomes `/` |
| A10 | A failed NextAuth sign-in shows "Failed to create session" |

Gates: full storefront suite 1,269 tests pass in 104 files, `eslint . --max-warnings 0`, `prettier --check .`, `next typegen && tsc --noEmit`, `npm run build` (production) passes.

**Found by the build, not by the tests:** a `"use server"` module may export only async functions; the first version exported the error text as a constant and the build refused it. The constant is private now and the tests repeat the text.

## 2. Browser run (production build, two hosts)

Storefront `localhost:3202` against the backend at `127.0.0.1:5102` with Google's calls faked (details and the 18 checks in the backend test-cases file §2): signed in as the Google account and landed on `/user/orders`; no `oauth_temp_*` cookie; the address no longer holds the code; one exchange POST; replay of a used code and an expired code both show the error page; no code shows the error page. At 375 px the error screen fits (no horizontal overflow, button and text readable; screenshot checked). Sentry blocked in the browser and the server.

## 3. Not run here

Real Google, production hosts, and the live check after release: sign in with a Google account on `iqbalbookdepot.com`, once with a new account and once with an existing one.
