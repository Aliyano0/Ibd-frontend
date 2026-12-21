/**
 * The security headers of every page (spec 041 §7.4, 053 §3). `next.config.ts` hands them to the host, which adds them
 * without running any code. They were set in `proxy.ts` before, so the proxy had to run for every page and every link
 * loaded in advance, cached or not (spec 072 §4.1). `CSP_ENFORCE` is therefore read when the site is built.
 */
import { CONTENT_SECURITY_POLICY, cspHeaderName } from "./csp";

/** Pages, and nothing else: not the API routes, the build's files or pictures */
const EVERY_PAGE =
  "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)";

export const securityHeaderRules = (enforceCsp = process.env.CSP_ENFORCE === "true") => [
  {
    source: EVERY_PAGE,
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-XSS-Protection", value: "1; mode=block" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // Report-only by default: the policy cannot block the payment element until a full staging run (M1 + a 3DS2 M2)
      // has been watched with no violations. The directives are documented in `lib/csp.ts`.
      { key: cspHeaderName(enforceCsp), value: CONTENT_SECURITY_POLICY },
    ],
  },
  {
    // Spec 053 §3: a review link is private. Its token is never sent as a referrer and the page is never stored.
    // After the rule above, because the last value of a header is the one sent.
    source: "/review/:token",
    headers: [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Cache-Control", value: "no-store" },
    ],
  },
];
