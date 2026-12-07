# 064 — Progress: Google sign-in one-time code (storefront)

Spec: [064-google-signin-handoff.md](./064-google-signin-handoff.md) · Backend: `ibd-backend/specs/065-Progress.md`

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Plan | Fault, design | ✅ written | 2026-12-08 | Waiting for the owner's yes |
| 1. Action and page | `completeGoogleOAuth(code)`, run-once guard, code removed from the address | ✅ | 2026-12-08 | `clearOAuthCookies` and the cookie reads are gone |
| 2. Tests and test-cases file | Unit and local browser run | ✅ | 2026-12-08 | See [TEST-CASES](./064-google-signin-handoff-TEST-CASES.md) |
| 3. Release | After the backend | ✅ | 2026-12-08 | FE main `d9fd1df`, CI 47924968321 green, Vercel success, after the backend deploy. Owner confirmed live: existing and new Google accounts sign in. Rollback: `4e9bc87` |
