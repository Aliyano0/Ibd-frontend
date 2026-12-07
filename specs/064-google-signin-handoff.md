# 064 — Google sign-in: one-time code instead of cookies between two hosts (storefront)

**Status:** planned 2026-12-08, not built. Backend half and the full evidence: `ibd-backend/specs/065-google-signin-handoff.md`. State: [064-Progress.md](./064-Progress.md).

## 1. Fault

After the Google consent screen the page `/auth/google/callback` shows "OAuth tokens not found. Please try signing in again." The backend sets the three `oauth_temp_*` cookies on its own host (`hf.space`); `completeGoogleOAuth` (`app/actions/google-auth.ts`) reads `cookies()` of the storefront's host (`iqbalbookdepot.com`) and never sees them. Production logs show, per attempt, two `POST /auth/google/callback` (the action) and no sign-in request after them.

## 2. Change

1. `app/auth/google/callback/page.tsx` reads `code` from the address and removes it from the address bar at once (`history.replaceState`), so it does not stay in history or leak as a Referer.
2. `completeGoogleOAuth(code)` (server action) posts the code to the backend's `POST /auth/oauth/exchange` through `backendFetch` (the signed server call) and returns `{ accessToken, refreshToken, user }`. A refusal (401, network, shape) answers the existing error text, "Authentication failed. Please try signing in again."
3. The rest of the page stays: `signIn("google-oauth", …)`, `update()`, redirect to `safeCallbackPath(returnTo)`. `clearOAuthCookies` and the `oauth_temp_*` reads are removed.
4. **Run once.** The effect depends on `useSession().update`, which changes identity when the session finishes loading, so the page ran its step twice (two POSTs per attempt in the logs). With a single-use code the second call would be refused and the error page would replace a successful sign-in. A `useRef` guard makes the exchange run once.
5. A missing or empty `code` shows the same error without calling the backend.

Unchanged: `auth.ts`, `auth.config.ts` (`google-oauth` provider), `proxy.ts`, the login and register Google buttons.

## 3. Release

After the backend (spec 065) is live. Between the two Google sign-in stays as it is now. Owner decides when.

## 4. Checks planned

Unit tests of the page and the action (code read and removed from the address, exchange called once even when the effect runs twice, refusal shows the error, no code shows the error, a good answer signs in and redirects to a safe path). Local browser run against a local backend with Google's two calls faked: sign-in works, a reload of the callback address with the same code fails cleanly, an expired code fails cleanly, the cookies of the old design are absent. Phone width 375 for the callback and error screens.
