/**
 * Phase 1 audit-fix regressions (spec 041 §7.1–§7.3)
 *
 * Three fixes landed before the payment iframe did, because each one lowers the blast
 * radius of an XSS foothold on /checkout. Code-level fixes silently rot: someone
 * re-enables SVG optimisation, someone adds a `console.log` back to the auth flow, and
 * nothing fails. These are the tripwires.
 */

import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import nextConfig from "@/next.config";
import { getCSRFTokenPair } from "@/app/actions/csrf";
import { purgeLegacyCsrfSignature } from "@/lib/csrf";

const root = path.resolve(__dirname, "../..");
const read = (relative: string) => readFileSync(path.join(root, relative), "utf8");

describe("F1 — remote SVG optimisation stays disabled (§7.1)", () => {
  it("next.config keeps dangerouslyAllowSVG false", () => {
    expect(nextConfig.images?.dangerouslyAllowSVG).toBe(false);
    // The sandbox CSP is what makes the flag meaningful if it is ever flipped back
    expect(nextConfig.images?.contentSecurityPolicy).toContain("script-src 'none'");
  });
});

describe("F2 — auth flow logs no token material (§7.2)", () => {
  const source = read("auth.config.ts");

  it("has exactly one console.log, and it is the dev-only trace helper", () => {
    const consoleLogs = [...source.matchAll(/console\.log\(/g)];
    expect(consoleLogs).toHaveLength(1);
    // Guarded by NODE_ENV, so it is silent in production
    expect(source).toMatch(/NODE_ENV !== ["']production["'][\s\S]{0,160}console\.log\(/);
  });

  it("never logs a token, expiry or the signing-in email alongside it", () => {
    const consoleCalls = [...source.matchAll(/console\.(log|error|warn)\([\s\S]{0,300}?\);/g)].map(
      (match) => match[0],
    );
    expect(consoleCalls.length).toBeGreaterThan(0);

    for (const call of consoleCalls) {
      // Literal labels such as `reason: 'malformed_token'` are enum-ish and safe; what
      // must never appear is the *value* — a variable or property holding token
      // material, an expiry or the customer's email.
      const withoutLiterals = call
        .replace(/'[^']*'/g, "''")
        .replace(/"[^"]*"/g, '""')
        .replace(/`[^`]*`/g, "``");
      expect(withoutLiterals).not.toMatch(
        /\b(token|accessToken|refreshToken|expires?|expiry|exp)\b|\bemail\b|password|secret/i,
      );
    }
  });
});

describe("F3 — the CSRF signature is memory-only (§7.3)", () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("purges a legacy sessionStorage copy on mount", () => {
    sessionStorage.setItem("csrf-signature", "legacy-harvestable-signature");

    purgeLegacyCsrfSignature();

    expect(sessionStorage.getItem("csrf-signature")).toBeNull();
  });

  it("never writes the fetched pair to sessionStorage", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ csrfToken: "token", csrfSignature: "signature" }),
      }),
    );

    const pair = await getCSRFTokenPair();

    expect(pair).toEqual({ token: "token", signature: "signature" });
    expect(setItem).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("csrf-signature")).toBeNull();
    setItem.mockRestore();
  });

  it("returns null instead of throwing when the token endpoint is down", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));

    await expect(getCSRFTokenPair()).resolves.toBeNull();
  });

  it("never calls the backend from the browser — the deployment constraint (§7.3)", () => {
    // The tripwire for the architectural change, not just the storage one. `lib/csrf.ts` used to
    // `fetch(…/csrf-token, { credentials: 'include' })`. The Hugging Face Space free tier will not
    // carry custom headers on a browser→backend request, and a credentialed cross-origin call must
    // also clear the backend's CORS allow-list — which lists no Space origin. The pair now comes from
    // the server action, so no client module may reach for the API again.
    const csrfSource = read("lib/csrf.ts");

    expect(csrfSource).not.toMatch(/\bfetch\s*\(/);
    expect(csrfSource).not.toMatch(/NEXT_PUBLIC_API_URL/);
    // …and the reader that could have reintroduced a browser-side dependency is gone entirely.
    expect(csrfSource).not.toMatch(/getCSRFTokenFromCookie/);
  });
});
