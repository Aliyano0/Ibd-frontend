/**
 * CSRF legacy cleanup (audit F3, spec 041 §7.3) — and nothing else.
 *
 * This module used to fetch the CSRF pair **from the browser** — a credentialed `GET` to
 * `/csrf-token` on the configured API base. Described in prose rather than pasted as code, and with
 * the env var named only as "the configured API base", because the regression test asserts this file
 * mentions neither a `fetch` call nor that variable: a client module that still names the API
 * endpoint is one edit away from using it.
 *
 * That was the storefront's last remaining browser→backend call, and it cannot work
 * where this app is deployed. `app/actions/csrf.ts` had already documented why: the
 * Hugging Face Space free tier will not carry custom headers on a browser→backend
 * request, and a cross-origin call with `credentials: 'include'` must additionally
 * clear the backend's CORS allow-list — which lists no Space origin. The pair is now
 * fetched **server-side** by `getCSRFTokenPair()` (spec 039's pattern for the receipt
 * upload, reused by spec 041's checkout) and handed to the caller, which passes it into
 * the order/payment server actions; those attach it as request headers **on the
 * server**, where headers do pass. The backend's `optionalCsrfProtection` validates the
 * pair from the `X-XSRF-TOKEN` / `X-XSRF-SIGNATURE` headers, so no cookies are needed.
 *
 * So nothing in this file may read, write or fetch the pair any more. The cookie reader that used to
 * pull `XSRF-TOKEN` out of `document.cookie` goes with it: it had no callers left, and a cookie
 * reader in a client module is exactly the shape of bug this change is removing.
 *
 * What remains is the one-time cleanup from the same audit. The signature used to be written to
 * `sessionStorage`, where any script on the origin could read it for the life of the tab — and that
 * signature is the HMAC that makes a guest pair valid, so a single XSS foothold could forge guest
 * actions. **Production still runs the pre-041 bundle that writes it**, so browsers that have visited
 * /checkout carry a harvestable copy that this build has to remove on first load. That is why the
 * purge is called explicitly on mount rather than left to a module side effect.
 */

/** The key the pre-F3 build wrote. Never reuse this name for anything else. */
const LEGACY_CSRF_STORAGE_KEY = 'csrf-signature';

/**
 * Remove a harvestable CSRF signature left in `sessionStorage` by an older build.
 *
 * Idempotent, safe on every mount, and a no-op on the server. Best-effort by design:
 * storage can be disabled or partitioned, and the purge must never break checkout.
 */
export function purgeLegacyCsrfSignature(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(LEGACY_CSRF_STORAGE_KEY);
  } catch {
    // sessionStorage can throw when storage is disabled or partitioned; purging is
    // best-effort and must never break checkout.
  }
}
