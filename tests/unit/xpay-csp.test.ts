import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  API_ORIGIN,
  CONTENT_SECURITY_POLICY,
  CSP_DIRECTIVES,
  CSP_HEADER_ENFORCING,
  CSP_HEADER_REPORT_ONLY,
  GOOGLE_MAPS_EMBED_ORIGIN,
  IS_PRODUCTION,
  MASTERCARD_3DS_ORIGIN,
  SENTRY_INGEST_ORIGIN,
  XPAY_API_ORIGINS,
  XPAY_MODE,
  XPAY_SDK_ORIGIN,
  META_PIXEL_SCRIPT_ORIGIN,
  META_PIXEL_EVENTS_ORIGIN,
  apiOriginFrom,
  buildCspDirectives,
  cspHeaderName,
  xpayApiOriginsFor,
} from "@/lib/csp";
import { securityHeaderRules } from "@/lib/securityHeaders";
import { STORE } from "@/lib/business";

/**
 * Spec 041 §7.4 (X5) + §7.8 — the CSP that fronts the embedded payment element.
 *
 * These are *guard* tests, not cosmetic ones: every assertion below pins a decision made from a
 * real staging observation on 2026-09-30 (spec §7.9; test record §5d — the PCI/CSP DevTools
 * session — and §5e — the FE-12 violation console, which **corrected two of §5d's conclusions**).
 * The negative cases matter most, because each would break a live payment silently:
 *
 *  - adding `form-action` blocks the 3DS2 challenge POST (sent by a `srcdoc` frame that inherits
 *    our policy, to an issuer-chosen ACS host);
 *  - adding `frame-ancestors` is the wrong question: it governs *who may frame us*, while the FE-12
 *    console lines were about *what we frame*. (They are **not** evidence that the ACS documents
 *    inherit our policy — corrected 2026-09-30: the violation outlived our removing the directive, and
 *    neither our response nor the element document carries one, so it is Mastercard's own report-only
 *    policy. Clickjacking is already covered by `X-Frame-Options: DENY`.)
 *  - dropping `'unsafe-inline'` from `script-src` blocks Next's inline bootstrap and the SDK's
 *    inline 3DS auto-submit (a nonce cannot be injected into a document the SDK writes);
 *  - dropping the API origin from `connect-src` kills the SDK's SSE channel, which is opened
 *    **from our page**, not from inside the element iframe;
 *  - dropping **our own** API origin from `connect-src` (second run) breaks every browser-side API
 *    call this storefront makes — CSRF, guest order submission, order-status reads — so enforcement
 *    would take down checkout as a whole, Cash on Delivery included, which is not a payment bug;
 *  - putting `'unsafe-eval'` in the **enforced** policy, or leaving a plaintext origin in it: the
 *    dev-only tokens must not follow the policy into production.
 *
 * The second supervised run (same day) added two observations and one shape rule, both asserted
 * below: `connect-src` must name the origin the app actually fetches (derived, never hard-coded),
 * and the two policy shapes — enforced and local-dev — may differ in **exactly two tokens**.
 */
describe("XPay CSP (spec 041 §7.4)", () => {
  /**
   * The shape that will be **enforced** at go-live: a production build against a real API host.
   *
   * Asserted separately from the live constant *and* from the dev shape, because the point of the
   * split is the difference between them: `'unsafe-eval'` and the plaintext API origin are
   * development affordances, and the enforced policy must contain neither.
   */
  const ENFORCED = buildCspDirectives({
    apiOrigin: "https://api.example.com",
    allowUnsafeEval: false,
  });
  const DEV_SHAPE = buildCspDirectives({
    apiOrigin: "http://localhost:5000",
    allowUnsafeEval: true,
  });
  const ENFORCED_POLICY = ENFORCED.join("; ");

  /** One directive out of a joined policy — `''` when it is absent, which is itself the assertion. */
  const directive = (policy: string, name: string) =>
    policy.split("; ").find((d) => d.startsWith(name)) ?? "";

  it("allows the SDK script and the element iframe from the single confirmed origin", () => {
    expect(XPAY_SDK_ORIGIN).toBe("https://js.xstak.com");
    // The enforced `script-src` *in full*: no dev-only token may leak into the shipped policy.
    expect(directive(ENFORCED_POLICY, "script-src")).toBe(
      `script-src 'self' 'unsafe-inline' ${XPAY_SDK_ORIGIN} ${META_PIXEL_SCRIPT_ORIGIN}`,
    );
    expect(CONTENT_SECURITY_POLICY).toContain(XPAY_SDK_ORIGIN);
    expect(directive(CONTENT_SECURITY_POLICY, "frame-src")).toContain(XPAY_SDK_ORIGIN);
  });

  it("allows the API origins for the SDK SSE channel opened FROM OUR PAGE (FE-12)", () => {
    const connectSrc = directive(CONTENT_SECURITY_POLICY, "connect-src");
    expect(connectSrc).toContain("connect-src 'self'");
    // The correction that matters: this used to be `'self'` alone, on the strength of the
    // "the element talks to XPay from inside its iframe" observation. The FE-12 console showed
    // the SDK opening `https://xstak-pay-stg.xstak.com/public/v1/sse?pi_client_secret=…` from
    // our document, so both API origins must be reachable — stage and production.
    //
    // The "both" half is now conditional on NEXT_PUBLIC_XPAY_MODE being unset, which is how the
    // suite runs (no variable in tests/setup). Asserting the *default* rather than a constant is
    // deliberate: if the variable is ever set in the test environment, this fails loudly instead
    // of the suite quietly asserting a shape that is no longer the one FE-12 validated.
    expect(XPAY_MODE).toBeNull();
    expect(XPAY_API_ORIGINS.length).toBe(2);
    expect(connectSrc).toContain("https://xstak-pay.xstak.com");
    expect(connectSrc).toContain("https://xstak-pay-stg.xstak.com");
    // Still a host allow-list, never a blanket or a scheme wildcard.
    expect(connectSrc).not.toContain("*");
    expect(connectSrc.split(" ")).not.toContain("https:");
  });

  it("allows the Google Maps embed in frame-src only, scoped to the /maps/ path (spec 043)", () => {
    expect(GOOGLE_MAPS_EMBED_ORIGIN).toBe("https://www.google.com/maps/");
    for (const policy of [CONTENT_SECURITY_POLICY, ENFORCED_POLICY, DEV_SHAPE.join("; ")]) {
      // Allowed to be framed...
      expect(directive(policy, "frame-src").split(" ")).toContain(GOOGLE_MAPS_EMBED_ORIGIN);
      // ...but only that path: never the whole of google.com, a wildcard, or a bare scheme.
      expect(directive(policy, "frame-src").split(" ")).not.toContain("https://www.google.com");
      expect(directive(policy, "frame-src")).not.toContain("*");
      // And nowhere else: an embedded map needs no script or network access from our page.
      for (const name of ["script-src", "connect-src", "default-src", "object-src"]) {
        expect(directive(policy, name)).not.toContain("google.com");
      }
    }
    // The embed the page actually uses is on the allowed origin and path.
    expect(STORE.mapEmbedUrl.startsWith(GOOGLE_MAPS_EMBED_ORIGIN)).toBe(true);
  });

  it("allows the 3DS2 frames: Mastercard MTF/ACS and the API return URL (FE-12)", () => {
    const frameSrc = CSP_DIRECTIVES.find((d) => d.startsWith("frame-src")) ?? "";
    expect(frameSrc).toContain("frame-src 'self'");
    expect(frameSrc).toContain(XPAY_SDK_ORIGIN);
    expect(MASTERCARD_3DS_ORIGIN).toBe("https://mtf.gateway.mastercard.com");
    expect(frameSrc).toContain(MASTERCARD_3DS_ORIGIN);
    // The ACS frames our 3DS return/notify URL, which lives on the API host. Asserted against
    // whichever origins the active mode allows, so this holds under NEXT_PUBLIC_XPAY_MODE too.
    for (const origin of XPAY_API_ORIGINS) expect(frameSrc).toContain(origin);
  });

  /**
   * `NEXT_PUBLIC_XPAY_MODE` is the switch that drops the staging host at go-live.
   *
   * It is a *narrowing* switch with a safe default, and these cases pin both halves of that claim:
   * an unset or unrecognised value must leave the FE-12-validated pair intact, and a recognised one
   * must yield exactly one host — never zero (which would block the payment page) and never a
   * wildcard. `XPAY_MODE` is read once at module load from the ambient env, so these assert the
   * *default* shape; the narrowed shapes are exercised by building the directives directly below
   * with an explicit API-origin list, which is the same code path the constant feeds.
   */
  describe("NEXT_PUBLIC_XPAY_MODE narrows the XPay origins (go-live switch)", () => {
    it("defaults to both when unset, which is the shape FE-12 validated", () => {
      expect(XPAY_MODE).toBeNull();
      expect(XPAY_API_ORIGINS).toEqual([
        "https://xstak-pay.xstak.com",
        "https://xstak-pay-stg.xstak.com",
      ]);
    });

    it("keeps the SDK and Mastercard origins regardless of mode — only the API host varies", () => {
      // Narrowing must not touch the two origins the 3DS2 challenge depends on. Dropping either
      // would break the challenge, which is the failure §2.2m's discarded reasoning would have caused.
      // The SDK is allowed in `script-src` and `frame-src`, NOT `connect-src` — the element is a
      // document we load, and its own API calls leave from inside its own iframe.
      const policy = buildCspDirectives({
        apiOrigin: null,
        xpayOrigins: xpayApiOriginsFor("test"),
      }).join("; ");

      expect(policy).toContain(
        `script-src 'self' 'unsafe-inline' ${XPAY_SDK_ORIGIN} ${META_PIXEL_SCRIPT_ORIGIN}`,
      );
      const frameSrc = policy.match(/frame-src [^;]*/)?.[0] ?? "";
      expect(frameSrc).toContain(XPAY_SDK_ORIGIN);
      expect(frameSrc).toContain(MASTERCARD_3DS_ORIGIN);
    });

    it("never widens to a wildcard or a bare scheme, whatever the mode", () => {
      const connectSrc = CSP_DIRECTIVES.find((d) => d.startsWith("connect-src")) ?? "";
      expect(connectSrc).not.toContain("*");
      expect(connectSrc.split(" ")).not.toContain("https:");
      // And the enumerated form is what the narrowing relies on: exactly the documented hosts.
      for (const origin of XPAY_API_ORIGINS) {
        expect(["https://xstak-pay.xstak.com", "https://xstak-pay-stg.xstak.com"]).toContain(
          origin,
        );
      }
    });

    /**
     * The narrowed shapes, built through the same function the constant feeds. Without this the
     * suite would only ever prove the *default*; a go-live deploy sets `live` and would then be
     * running a configuration no assertion had ever produced.
     */
    it("drops the other host from connect-src AND frame-src when narrowed", () => {
      for (const mode of ["live", "test"] as const) {
        const kept = xpayApiOriginsFor(mode)[0]!;
        // The *full* origin of the other environment: the bare label 'xstak-pay' is a substring of
        // both hosts, so asserting on it would fail even for the host being kept.
        const dropped =
          mode === "live" ? "https://xstak-pay-stg.xstak.com" : "https://xstak-pay.xstak.com";

        const built = buildCspDirectives({ apiOrigin: null, xpayOrigins: [kept] }).join("; ");
        const connectSrc = built.match(/connect-src [^;]*/)?.[0] ?? "";
        const frameSrc = built.match(/frame-src [^;]*/)?.[0] ?? "";

        // The kept host is in both directives — dropping it from either breaks the payment page.
        for (const src of [connectSrc, frameSrc]) {
          expect(src).toContain(kept);
          // ...and the *other* environment is genuinely gone, not merely unasserted.
          expect(src).not.toContain(dropped);
        }
      }
    });

    it("keeps the SDK, ACS and our own origin when narrowed — only the XPay API host moves", () => {
      // The go-live trim must not be able to remove something the 3DS2 challenge depends on.
      // That is precisely the failure §2.2m's discarded reasoning would have caused.
      const built = buildCspDirectives({
        apiOrigin: "https://api.example.com",
        xpayOrigins: xpayApiOriginsFor("live"),
      }).join("; ");

      expect(built).toContain(XPAY_SDK_ORIGIN);
      expect(built).toContain(MASTERCARD_3DS_ORIGIN);
      expect(built).toContain("https://api.example.com");
      expect(built).not.toContain("https://xstak-pay-stg.xstak.com");
    });

    it("refuses to narrow to nothing — an empty list would block the payment page outright", () => {
      // Not hypothetical: a typo'd mode that resolved to an empty allow-list would be a total
      // checkout outage, which is worse than the extra host the default tolerates.
      for (const mode of ["live", "test", null] as const) {
        expect(xpayApiOriginsFor(mode).length).toBeGreaterThan(0);
      }
    });
  });

  it("never sends frame-ancestors — it answers 'who may frame us', not 'what we frame' (FE-12)", () => {
    expect(CONTENT_SECURITY_POLICY).not.toContain("frame-ancestors");
    // ...and clickjacking is still covered, by a header sent with every page. The two
    // are different questions: frame-ancestors would govern what may frame us.
    expect(securityHeaderRules()[0]!.headers).toContainEqual({
      key: "X-Frame-Options",
      value: "DENY",
    });
  });

  it("never narrows form-action — the 3DS2 challenge POSTs cross-origin from a srcdoc frame", () => {
    expect(CONTENT_SECURITY_POLICY).not.toContain("form-action");
    // The ACS host is allow-listed for *framing* above, but never as a form target: the challenge
    // POST is made by a document the SDK writes, to an issuer-chosen host we cannot pin.
    expect(CSP_DIRECTIVES.some((d) => d.startsWith("form-action"))).toBe(false);
  });

  it("keeps unsafe-inline for scripts — Next bootstrap and the SDK 3DS auto-submit need it", () => {
    for (const policy of [ENFORCED_POLICY, CONTENT_SECURITY_POLICY]) {
      const scriptSrc = directive(policy, "script-src");
      expect(scriptSrc).toContain("'unsafe-inline'");
      // Never a script wildcard, in either shape.
      expect(scriptSrc).not.toContain("*");
    }
    // ...but no eval in the *enforced* policy — the dev-only token is pinned separately below.
    expect(directive(ENFORCED_POLICY, "script-src")).not.toContain("unsafe-eval");
  });

  it("retains the baseline hardening and no wildcard origins", () => {
    for (const policy of [ENFORCED_POLICY, CONTENT_SECURITY_POLICY]) {
      expect(policy).toContain("default-src 'self'");
      expect(policy).toContain("object-src 'none'");
      expect(policy).toContain("base-uri 'self'");
      expect(policy.split(" ")).not.toContain("*");
    }
    // No plaintext origin may survive into the enforced policy…
    expect(ENFORCED_POLICY).not.toContain("http://");
    // …and the only one the live policy may carry is loopback, because that is where the app's own
    // `NEXT_PUBLIC_API_URL` fallback points (observation 7). Deliberately strict: any other
    // `http://` left behind after stripping loopback is a real host reaching a payment page in
    // cleartext, which is a decision someone has to make on purpose, not inherit.
    expect(CONTENT_SECURITY_POLICY.replace(/http:\/\/localhost(?::\d+)?/g, "")).not.toContain(
      "http://",
    );
  });

  it("sends the report-only header until enforcement is explicitly enabled", () => {
    expect(cspHeaderName(false)).toBe(CSP_HEADER_REPORT_ONLY);
    expect(cspHeaderName(true)).toBe(CSP_HEADER_ENFORCING);
    expect(CSP_HEADER_REPORT_ONLY).toContain("Report-Only");
  });

  it("is actually sent with every page (a policy nobody sends protects nobody)", () => {
    // `edge-rules.test.ts` checks which addresses get it
    const sent = (enforce?: boolean) => securityHeaderRules(enforce)[0]!.headers;
    expect(sent()).toContainEqual({ key: CSP_HEADER_REPORT_ONLY, value: CONTENT_SECURITY_POLICY });
    expect(sent(true)).toContainEqual({
      key: CSP_HEADER_ENFORCING,
      value: CONTENT_SECURITY_POLICY,
    });
    const config = readFileSync(resolve(__dirname, "../../next.config.ts"), "utf8");
    expect(config).toContain("return securityHeaderRules();");
    // The env flag is the only thing that may switch it to enforcing.
    const rules = readFileSync(resolve(__dirname, "../../lib/securityHeaders.ts"), "utf8");
    expect(rules).toMatch(/process\.env\.CSP_ENFORCE === ['"]true['"]/);
    // ...and the value it sends is exactly the directive list, in order.
    expect(CONTENT_SECURITY_POLICY).toBe(CSP_DIRECTIVES.join("; "));
  });

  it("documents the Permissions-Policy trap instead of shipping a header that would break passkeys", () => {
    const source = readFileSync(resolve(__dirname, "../../lib/csp.ts"), "utf8");
    // The finding that matters: the card iframe delegates WebAuthn (`allow="publickey-credentials-get *"`),
    // so any future Permissions-Policy header must include that grant.
    expect(source).toContain("publickey-credentials-get");
    expect(source).toContain("srcdoc");
    expect(source).toContain("form-action");
    // ...and both omissions are documented as deliberate, so neither looks like an oversight.
    expect(source).toContain("frame-ancestors");
  });

  it("allows the Meta Pixel: script host in script-src, event host in connect-src, nothing framed (spec 071)", () => {
    expect(META_PIXEL_SCRIPT_ORIGIN).toBe("https://connect.facebook.net");
    expect(META_PIXEL_EVENTS_ORIGIN).toBe("https://www.facebook.com");
    for (const policy of [CONTENT_SECURITY_POLICY, ENFORCED_POLICY, DEV_SHAPE.join("; ")]) {
      expect(directive(policy, "script-src").split(" ")).toContain(META_PIXEL_SCRIPT_ORIGIN);
      expect(directive(policy, "connect-src").split(" ")).toContain(META_PIXEL_EVENTS_ORIGIN);
      // Exact hosts only, and never framed: Meta needs no iframe on our pages.
      expect(policy).not.toContain("facebook.com/");
      expect(policy).not.toContain("*.facebook");
      expect(directive(policy, "frame-src")).not.toContain("facebook");
      // The event host can send, not run code.
      expect(directive(policy, "script-src")).not.toContain(META_PIXEL_EVENTS_ORIGIN);
    }
  });

  it("allows Sentry's exact ingest host in connect-src, never a wildcard (spec 042)", () => {
    const connectSrc = directive(CONTENT_SECURITY_POLICY, "connect-src");

    expect(connectSrc).toContain(SENTRY_INGEST_ORIGIN);
    expect(connectSrc).toContain(".ingest.de.sentry.io");
    expect(connectSrc).not.toContain("*");
  });

  it("allows our own API origin in connect-src — the app fetches it from the browser (FE-12, second run)", () => {
    const connectSrc = directive(CONTENT_SECURITY_POLICY, "connect-src");
    // The violation this case exists for, from the second supervised run:
    //   csrf.ts:50 Connecting to 'http://localhost:5000/api/v1/csrf-token' violates the following
    //   Content Security Policy directive: "connect-src 'self' https://xstak-pay.xstak.com …"
    // The CSRF pair, the guest order submission and the order-status reads are plain browser
    // `fetch`es to NEXT_PUBLIC_API_URL, so enforcing without this origin takes checkout down as a
    // whole — Cash on Delivery included — for a reason that is not about payments at all.
    expect(API_ORIGIN).not.toBeNull();
    expect(connectSrc).toContain(API_ORIGIN as string);
    // The **origin**, not the base URL: a path in a CSP token matches nothing, so the violation
    // would survive a fix that looks right in the diff. This is the failure mode a runtime check
    // cannot see.
    expect(connectSrc).not.toContain("/api/v1");

    // Drift guard — the reason this is derived rather than written down. The policy must name the
    // origin these modules actually call, so the two cannot disagree; change the fallback in any of
    // them and this fails here instead of the policy quietly going stale.
    //
    // Only the two modules that still hold the literal. `lib/csrf.ts` lost its browser fetch when
    // checkout moved to the server-side CSRF action, and the dead `clientOrderSubmission.ts` is gone —
    // both would have made this list name files that no longer call anything, which is how a drift
    // guard quietly stops guarding.
    for (const file of ["../../lib/api-client.ts", "../../app/actions/csrf.ts"]) {
      expect(readFileSync(resolve(__dirname, file), "utf8")).toMatch(
        /process\.env\.NEXT_PUBLIC_API_URL \|\| ['"]http:\/\/localhost:5000\/api\/v1['"]/,
      );
    }
  });

  it("derives the API origin from the configured URL, and never invents one", () => {
    expect(apiOriginFrom("http://localhost:5000/api/v1")).toBe("http://localhost:5000");
    expect(apiOriginFrom("https://api.ibd.com.pk/api/v1")).toBe("https://api.ibd.com.pk");
    expect(apiOriginFrom("https://api.ibd.com.pk/api/v1/")).toBe("https://api.ibd.com.pk");
    expect(apiOriginFrom("https://api.ibd.com.pk:8443/api/v1?x=1")).toBe(
      "https://api.ibd.com.pk:8443",
    );
    // Same-origin (already covered by `'self'`), non-http schemes and unparseable input add
    // *nothing*: this helper may only ever remove entries, never widen the payment page's policy
    // with an origin nobody chose.
    expect(apiOriginFrom("/api/v1")).toBeNull();
    expect(apiOriginFrom("")).toBeNull();
    expect(apiOriginFrom(undefined)).toBeNull();
    expect(apiOriginFrom("javascript:alert(1)")).toBeNull();
    expect(apiOriginFrom("not a url")).toBeNull();
    // A null origin contributes no token at all — no stray space, no empty entry.
    expect(directive(buildCspDirectives({ apiOrigin: null }).join("; "), "connect-src")).toBe(
      `connect-src 'self' ${XPAY_API_ORIGINS.join(" ")} ${SENTRY_INGEST_ORIGIN} ${META_PIXEL_EVENTS_ORIGIN}`,
    );
  });

  it("keeps 'unsafe-eval' in the dev shape only, and the two shapes differ in nothing else", () => {
    // All six of the second run's reports came from
    // `react-server-dom-turbopack-client.browser.development.js`: React's **development**
    // React-Server-Components client evaluates the module payload the server sends it, and a built
    // app loads the `.production.js` variant that does not. So it is a development affordance,
    // never a shipped one — and this is the case that keeps it that way.
    expect(directive(DEV_SHAPE.join("; "), "script-src")).toBe(
      `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${XPAY_SDK_ORIGIN} ${META_PIXEL_SCRIPT_ORIGIN}`,
    );
    expect(directive(ENFORCED_POLICY, "script-src")).not.toContain("unsafe-eval");

    // The live policy follows NODE_ENV (Vitest runs as 'test', i.e. the dev shape).
    if (IS_PRODUCTION) {
      expect(directive(CONTENT_SECURITY_POLICY, "script-src")).not.toContain("unsafe-eval");
    } else {
      expect(directive(CONTENT_SECURITY_POLICY, "script-src")).toContain("'unsafe-eval'");
    }

    // The shape rule itself: exactly two directives may ever differ between what production
    // enforces and what development serves (`script-src`, `connect-src`). Every other directive is
    // shared verbatim, so a new dev-only widening cannot be added without failing here.
    expect(DEV_SHAPE).toHaveLength(ENFORCED.length);
    const differing = ENFORCED.filter((d, i) => d !== DEV_SHAPE[i]);
    expect(differing).toHaveLength(2);
    expect(differing[0]).toContain("script-src");
    expect(differing[1]).toContain("connect-src");
  });
});
