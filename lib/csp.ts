/**
 * Content-Security-Policy for the storefront — spec 041 §7.4 (X5) / §7.8.
 *
 * Why this module exists rather than a string literal in `proxy.ts`: every value below was
 * *observed* during the 2026-09-30 staging runs rather than copied from a template, and
 * several of those observations **contradicted** a plausible assumption. Keeping them named and
 * commented means the next person to touch a header cannot silently re-break the 3DS step.
 *
 * The observations (spec 041 §7.9, test record §5d + §5e, frontend change-log 2.2d–2.2g):
 *
 *  1. The card fields render inside a **cross-origin iframe** — the XPay Web SDK script *and*
 *     that iframe are both served from `https://js.xstak.com` (stage document:
 *     `v5/core-stage/index.html`, production: `v5/xpay.js`; the API base differs —
 *     `xstak-pay-stg` vs `xstak-pay` — but the **origin does not**). One constant therefore
 *     covers script and frame, in both environments.
 *  2. The element POSTs the encrypted card values to the XPay API **from inside that iframe**,
 *     so that request is governed by the iframe's own policy, not this one. **But the SDK also
 *     opens a server-sent-events channel to the API host from OUR page**:
 *     `https://xstak-pay-stg.xstak.com/public/v1/sse?pi_client_secret=…` — logged as a
 *     `connect-src` violation in the FE-12 run. That is why the API origin(s) are listed
 *     below: the first version of this policy said `'self'` only, on the strength of the
 *     iframe observation, and the SSE call corrected it.
 *  3. The **3DS2** step frames two *real* third-party origins — Mastercard's MTF/ACS
 *     (`https://mtf.gateway.mastercard.com`) and the XPay API host itself (the ACS frames our
 *     return URL) — alongside the SDK-injected `srcdoc` overlay. They are `frame-src`
 *     entries, not `form-action` ones.
 *  4. **`frame-ancestors` is deliberately absent and must stay absent** — but *not* for the reason
 *     first recorded here, which was wrong. The FE-12 console reported *"Framing
 *     'https://mtf.gateway.mastercard.com/' violates … `frame-ancestors 'self'`"* from inside the MTF
 *     frame, and I concluded the 3DS documents **inherit this policy**. They do not. Two independent
 *     checks settle it, both from 2026-09-30:
 *       (a) the violation **kept appearing after the directive was removed from ours** — a policy that
 *           no longer contains `frame-ancestors` cannot be the one reporting a `frame-ancestors`
 *           violation; and
 *       (b) our own response header carries no `frame-ancestors` (verified with `curl`), and
 *           `https://js.xstak.com/v5/core-stage/index.html` — the element document — serves **no CSP at
 *           all** (plain S3/CloudFront header list).
 *     So the policy being violated is **Mastercard's own report-only `frame-ancestors 'self'`** on the
 *     ACS document: a response we neither serve nor control, and therefore cannot relax. It blocks
 *     nothing — the run it appeared in completed the 3DS challenge and the payment, and the sibling
 *     `…/callbackInterface/cspViolationReport` `ERR_BLOCKED_BY_CLIENT` is an ad blocker refusing
 *     *their* reporting endpoint, not us.
 *     Leaving it out of our policy is still right, on the simpler ground that was true from the start:
 *     `frame-ancestors` governs *who may frame us*, while these violations are about *what we frame*.
 *     Clickjacking protection is `X-Frame-Options: DENY`, which `proxy.ts` sends on every response.
 *  5. **`form-action` must stay unset.** The challenge is POSTed from a `srcdoc` frame (which
 *     inherits this policy) to an **issuer-chosen** ACS host, so it cannot be pinned — and
 *     pinning it is the fastest way to break OTP entry.
 *  6. **`script-src` must keep `'unsafe-inline'`.** A nonce cannot be injected into a document
 *     the SDK generates, and Next.js' inline bootstrap/hydration scripts need it too (see the
 *     nonce note in spec §7.4 before tightening either of them).
 *  7. **Our own API origin was needed in `connect-src` — and no longer is.** The second run
 *     reported *"Connecting to `http://localhost:5000/api/v1/csrf-token` violates the following
 *     Content Security Policy directive: `connect-src 'self' https://xstak-pay.xstak.com
 *     https://xstak-pay-stg.xstak.com`"* from `lib/csrf.ts:50`. That was **not** a payment finding:
 *     the CSRF pair, the guest order submission and the order-status reads were all plain browser
 *     `fetch`es to `NEXT_PUBLIC_API_URL`, so enforcing without that origin would have broken
 *     **checkout as a whole**, Cash on Delivery included, for a reason that has nothing to do with
 *     XPay — which is the argument for watching a report-only policy before shipping it, rather than
 *     widening it after a customer complains.
 *
 *     That browser fetch no longer exists. The CSRF pair moved server-side to `getCSRFTokenPair()`
 *     (`app/actions/csrf.ts` — spec 039's pattern, which the receipt upload already used), so **the
 *     storefront now makes no browser→backend call at all**; the only cross-origin browser interaction
 *     left is the Google sign-in `href`, a navigation, which CORS does not govern. The origin below
 *     is therefore **belt-and-braces**: it costs nothing, it keeps the policy correct if a future
 *     feature ever does call the API from the browser, and removing it would be churn for no gain. It
 *     stays **derived** from the same expression the callers use (see `API_ORIGIN`) rather than
 *     hard-coded, so it cannot drift from them either.
 *  8. **`'unsafe-eval'` is allowed in development only.** The second run also reported, six times,
 *     *"Evaluating a string as JavaScript violates the following … `script-src 'self'
 *     'unsafe-inline' https://js.xstak.com`"* from
 *     `react-server-dom-turbopack-client.browser.development.js`. The `.development.js` suffix is
 *     the whole story: React's **dev** React-Server-Components client evaluates the module payload
 *     it receives from the server, and the file only exists under `next dev`. A built app loads
 *     `…client.browser.production.js`, which does not, so the token is added when
 *     `NODE_ENV !== 'production'` and **must not** be in the enforced policy. Consequence to keep
 *     in mind: the zero-violation run that authorises `CSP_ENFORCE=true` is only meaningful against
 *     a **production build** (`next build && next start`) — a dev server legitimately reports
 *     violations that the shipped policy cannot produce, and equally cannot reveal the ones only a
 *     production bundle would.
 *
 * `POST https://mtf.gateway.mastercard.com/callbackInterface/cspViolationReport` appearing as
 * `net::ERR_BLOCKED_BY_CLIENT` in the FE-12 console is **not** our policy: `net::` here means a
 * browser extension or the client blocked it.
 *
 * Permissions-Policy is deliberately NOT set here. The card iframe declares
 * `allow="publickey-credentials-get *"` (WebAuthn/passkeys), and a Permissions-Policy header that
 * omits that feature would leave the delegate permission at its `self` default and silently disable
 * passkeys inside the payment frame. If a header is added later it must include
 * `publickey-credentials-get=(self "https://js.xstak.com")` — recorded in spec §7.4.
 */

/** The XPay Web SDK **and** element origin — see observation 1. */
export const XPAY_SDK_ORIGIN = "https://js.xstak.com";

/**
 * The XPay **API** origins the browser must be allowed to reach or frame — observations 2 and 3.
 *
 * Production base `https://xstak-pay.xstak.com` is from the vendor's Go-Live Guide; the stage
 * base is the host observed in the FE-12 console. They are **not** derivable from the SDK origin,
 * because the SDK is `js.xstak.com` in *both* — only the API host carries the `-stg` marker.
 *
 * `NEXT_PUBLIC_XPAY_MODE` narrows this to one host when set to `live` or `test`, which is how the
 * staging host gets dropped at go-live without editing code. **Unset (the default) means both**, and
 * that default is deliberate and load-bearing:
 *
 *  - it is the behaviour FE-12 was validated against, so an unset variable can never turn a
 *    validated policy into a different one;
 *  - the SDK decides at runtime which host to call, from inside its own iframe, and that choice
 *    cannot be read while the response headers are still being written. A `mode` the storefront
 *    guesses wrong therefore blocks the payment page rather than degrading it.
 *
 * So this is a *narrowing* switch with a safe default, never a source of truth. The backend's
 * `GET /payments/xpay/config` remains authoritative, and it exposes `mode` — the two must agree,
 * which is the trade-off to weigh before relying on the variable in anger.
 */
const XPAY_API_ORIGIN_LIVE = "https://xstak-pay.xstak.com";
const XPAY_API_ORIGIN_TEST = "https://xstak-pay-stg.xstak.com";

/** `live` | `test` | null when unset or unrecognised. */
export const XPAY_MODE: "live" | "test" | null = (() => {
  const raw = (process.env.NEXT_PUBLIC_XPAY_MODE ?? "").trim().toLowerCase();
  return raw === "live" || raw === "test" ? raw : null;
})();

/** Both documented API origins, in the order the policy lists them. */
export const ALL_XPAY_API_ORIGINS = [XPAY_API_ORIGIN_LIVE, XPAY_API_ORIGIN_TEST] as const;

/**
 * The origins a given mode is allowed to use. A function, not only a constant, so the narrowed
 * shapes are directly testable — the alternative is a switch whose production shape no assertion
 * has ever produced, which is exactly the configuration a go-live deploy runs.
 *
 * Unknown/absent mode yields **both**, never zero: an empty allow-list would block the payment page
 * outright, which is a worse failure than permitting one extra vendor host.
 */
export function xpayApiOriginsFor(mode: "live" | "test" | null): readonly string[] {
  if (mode === "live") return [XPAY_API_ORIGIN_LIVE];
  if (mode === "test") return [XPAY_API_ORIGIN_TEST];
  return ALL_XPAY_API_ORIGINS;
}

export const XPAY_API_ORIGINS: readonly string[] = xpayApiOriginsFor(XPAY_MODE);

/**
 * Mastercard's MTF/ACS — the 3-D Secure challenge host, observed framing (and being framed by)
 * the element during the FE-12 run. Listed for `frame-src` only: the challenge POST itself must
 * stay unpinned, because a `form-action` entry is what would break an issuer we have never seen.
 */
export const MASTERCARD_3DS_ORIGIN = "https://mtf.gateway.mastercard.com";

/**
 * Google Maps embed (spec 043, "Visit the store" map on the homepage).
 *
 * `frame-src` only — an embedded map needs nothing in `script-src`/`connect-src`, the frame runs its
 * own scripts under Google's origin. Scoped to the `/maps/` **path** (a trailing slash makes it a
 * prefix match), not the whole of `www.google.com`, so the rest of Google's site cannot be framed.
 * Note the path is checked against the iframe's original URL only, not after a redirect.
 */
export const GOOGLE_MAPS_EMBED_ORIGIN = "https://www.google.com/maps/";

/**
 * Sentry's ingest host for this project's DSN (spec 042), the only origin the browser SDK posts to.
 *
 * Exact host, not `*.ingest.de.sentry.io`: the DSN names one, and `connect-src` carries a standing
 * "no wildcard" invariant (tests/unit/xpay-csp.test.ts). Changing the Sentry project or region means
 * changing this constant with it.
 */
export const SENTRY_INGEST_ORIGIN = "https://o4512002683437056.ingest.de.sentry.io";

/**
 * Meta Pixel (frontend spec 071 §2). Exact hosts, like every other entry here.
 *
 * - `connect.facebook.net` serves `fbevents.js` and the Pixel's config script: `script-src` only.
 * - `www.facebook.com` receives the events. The Pixel sends them as `fetch`/`sendBeacon` calls (`connect-src`) or
 *   as an image (`img-src`, already open to any `https:` host). It is never framed.
 */
export const META_PIXEL_SCRIPT_ORIGIN = "https://connect.facebook.net";
export const META_PIXEL_EVENTS_ORIGIN = "https://www.facebook.com";

/** Header names: report-only until a full staging run shows zero violations, then enforce. */
export const CSP_HEADER_REPORT_ONLY = "Content-Security-Policy-Report-Only";
export const CSP_HEADER_ENFORCING = "Content-Security-Policy";

/**
 * The API base URL this storefront falls back to — observation 7.
 *
 * Not a guess and not a copy: it is the **same literal** `lib/api-client.ts:5` and
 * `app/actions/csrf.ts:17` use, so a configuration where the variable is unset makes the **server**
 * call *this* origin. A policy that described the intended origin instead of the one actually
 * called would be a policy that blocks the call.
 */
const DEFAULT_API_URL = "http://localhost:5000/api/v1";

/**
 * Normalise an API base URL to the origin a CSP directive can match — observation 7.
 *
 * `'http://localhost:5000/api/v1'` → `'http://localhost:5000'`. CSP matches **origins, not paths**,
 * so the path must go: left in place the token matches nothing, and the violation it was meant to
 * fix keeps happening.
 *
 * `null` means *"add nothing"*, and is returned deliberately for a relative base URL (`/api/v1` —
 * same-origin, where `'self'` already covers it), for a non-http(s) scheme, and for anything
 * unparseable. Widening the payment page's policy with an origin nobody chose would be worse than
 * the violation: this function may only ever *remove* entries, never invent one.
 */
export function apiOriginFrom(apiUrl: string | null | undefined): string | null {
  if (!apiUrl || apiUrl.startsWith("/")) return null;
  try {
    const { origin, protocol } = new URL(apiUrl);
    return protocol === "http:" || protocol === "https:" ? origin : null;
  } catch {
    return null;
  }
}

/** Our own API origin, exactly as the policy will list it (observation 7). */
export const API_ORIGIN = apiOriginFrom(process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL);

/**
 * `next dev` versus a built app — the condition for observation 8's `'unsafe-eval'`.
 *
 * Inlined at build time by Next, in the middleware bundle as everywhere else.
 */
export const IS_PRODUCTION = process.env.NODE_ENV === "production";

/**
 * The directives, in order.
 *
 * A function rather than a constant so the two shapes can be asserted side by side in
 * `tests/unit/xpay-csp.test.ts`: the **enforced** shape (production build, real API host) must
 * contain no `'unsafe-eval'` and no plaintext origin, while the local-dev shape does — and both
 * must keep every other token identical, so the difference can never grow beyond the two
 * documented ones.
 *
 * `form-action` and `frame-ancestors` are intentionally absent — see observations 4 and 5. Do not
 * add either without a staging 3DS2 run: they are the two easiest ways to break the challenge the
 * customer is halfway through.
 */
export function buildCspDirectives(
  options: {
    apiOrigin?: string | null;
    allowUnsafeEval?: boolean;
    /**
     * Which XPay API origins to allow. Defaults to the mode-derived set; overridable so the
     * narrowed `live`/`test` shapes — the ones a go-live deploy actually runs — can be asserted
     * without mutating the ambient environment.
     */
    xpayOrigins?: readonly string[];
  } = {},
): string[] {
  const apiOrigin = options.apiOrigin ?? null;
  const xpayOrigins = options.xpayOrigins ?? XPAY_API_ORIGINS;
  const connectSrc = [
    "'self'",
    ...(apiOrigin ? [apiOrigin] : []),
    ...xpayOrigins,
    SENTRY_INGEST_ORIGIN,
    META_PIXEL_EVENTS_ORIGIN,
  ];

  return [
    "default-src 'self'",
    // 'unsafe-inline': Next's inline bootstrap/hydration scripts + the SDK's 3DS auto-submit script.
    // 'unsafe-eval': development only — observation 8. Never in the enforced policy.
    // Meta Pixel script host (spec 071).
    `script-src 'self' 'unsafe-inline'${options.allowUnsafeEval ? " 'unsafe-eval'" : ""} ${XPAY_SDK_ORIGIN} ${META_PIXEL_SCRIPT_ORIGIN}`,
    // 'unsafe-inline': React style attributes and framer-motion write inline styles.
    "style-src 'self' 'unsafe-inline'",
    // Product/media imagery is Cloudinary-hosted; inline SVG/data URIs are used elsewhere.
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    // Our own API origin (observation 7) + the API host the SDK opens its SSE channel to **from our
    // page** (observation 2), Sentry (spec 042) and the Meta Pixel's event endpoint (spec 071).
    `connect-src ${connectSrc.join(" ")}`,
    // The element iframe (js.xstak.com), the 3DS challenge (Mastercard MTF/ACS) and the API host
    // that challenge frames back to, plus the Google Maps embed on the homepage (spec 043).
    // No `frame-ancestors` here — observation 4.
    `frame-src 'self' ${XPAY_SDK_ORIGIN} ${MASTERCARD_3DS_ORIGIN} ${GOOGLE_MAPS_EMBED_ORIGIN} ${xpayOrigins.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
  ];
}

/**
 * The policy actually sent: the enforced shape in production, the dev shape (with `'unsafe-eval'`)
 * everywhere else.
 */
export const CSP_DIRECTIVES: readonly string[] = buildCspDirectives({
  apiOrigin: API_ORIGIN,
  allowUnsafeEval: !IS_PRODUCTION,
});

/** The policy string as sent in the header. */
export const CONTENT_SECURITY_POLICY = CSP_DIRECTIVES.join("; ");

/**
 * Which header name to send. Report-only unless the environment explicitly opts in, so the policy
 * can be observed in staging (DevTools console + a full M1/M2 payment run) before it can block
 * anything — the sequencing the spec requires (§7.4 rollout).
 */
export function cspHeaderName(enforce: boolean): string {
  return enforce ? CSP_HEADER_ENFORCING : CSP_HEADER_REPORT_ONLY;
}
