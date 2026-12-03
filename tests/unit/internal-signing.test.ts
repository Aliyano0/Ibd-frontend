/**
 * Signed backend calls (frontend spec 048). The vectors are shared with the backend verifier (backend spec 051).
 */
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SERVICE_GET_PREFIXES,
  canonicalString,
  isServiceRead,
  sign,
  visitorFromHeaders,
} from "@/lib/internal-signing";
import { backendFetch } from "@/lib/backend-fetch";

const incoming = vi.hoisted(() => ({ headers: new Headers(), error: null as Error | null }));
vi.mock("next/headers", () => ({
  headers: async () => {
    if (incoming.error) throw incoming.error;
    return incoming.headers;
  },
}));
vi.mock("next/navigation", () => ({
  // Stands in for Next: rethrows its own control-flow errors, which carry a digest.
  unstable_rethrow: (error: unknown) => {
    if ((error as { digest?: string }).digest) throw error;
  },
}));

const SECRET = "unit-test-signing-secret-aaaaaaaaaaaaaaaa";
const API = "http://api.test.invalid/api/v1";

const fixture = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "tests/fixtures/internal-signing-vectors.json"), "utf8"),
);

describe("signing vectors shared with the backend", () => {
  it("signs every vector as the backend expects", () => {
    expect(fixture.vectors).toHaveLength(5);
    for (const vector of fixture.vectors) {
      expect(sign(fixture.secret, canonicalString(vector)), vector.name).toBe(vector.signature);
    }
  });
});

describe("isServiceRead", () => {
  it.each([
    "/products",
    "/products/slug/x",
    "/categories/tree-view",
    "/variants/1/images",
    "/payments/xpay/config",
    "/campaigns/slugs",
    "/campaigns/slug/back-to-school/products",
  ])("treats GET %s as a public read", (p) => expect(isServiceRead("GET", p, false)).toBe(true));

  it.each([
    ["GET", "/cart", false],
    ["GET", "/admin/users", false],
    ["GET", "/productsx", false],
    ["GET", "/shipping-methods/admin/all", false],
    ["POST", "/products", false],
    ["GET", "/products", true],
  ])("does not for %s %s (authorization: %s)", (method, p, auth) => {
    expect(isServiceRead(method, p, auth)).toBe(false);
  });

  it("keeps the same list as the backend middleware", () => {
    expect([...SERVICE_GET_PREFIXES]).toEqual([
      "/products",
      "/categories",
      "/brands",
      "/shipping-methods",
      "/store-settings",
      "/variants",
      "/payments/xpay/config",
      "/campaigns",
      "/kits",
    ]);
  });
});

describe("visitorFromHeaders", () => {
  it("prefers the platform's address header and takes its first entry", () => {
    const visitor = visitorFromHeaders(
      new Headers({
        "x-forwarded-for": "198.51.100.9, 10.0.0.1",
        "x-vercel-forwarded-for": "203.0.113.7",
        "user-agent": "UA",
        "x-vercel-id": "bom1::abc",
      }),
    );
    expect(visitor).toEqual({ ip: "203.0.113.7", userAgent: "UA", requestId: "bom1::abc" });
  });

  it("falls back to loopback, and drops characters a header cannot carry", () => {
    const visitor = visitorFromHeaders({ get: (n) => (n === "user-agent" ? "AاB" : null) });
    expect(visitor).toEqual({ ip: "127.0.0.1", userAgent: "AB", requestId: "" });
  });
});

describe("backendFetch", () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const sent = () => calls.at(-1)!.init.headers as Record<string, string>;

  beforeEach(() => {
    calls.length = 0;
    incoming.error = null;
    incoming.headers = new Headers({ "x-real-ip": "203.0.113.7", "user-agent": "UA" });
    vi.stubEnv("NEXT_PUBLIC_API_URL", API);
    vi.stubEnv("INTERNAL_API_HMAC_SECRET", SECRET);
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response("{}");
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("is plain fetch when no secret is configured", async () => {
    vi.stubEnv("INTERNAL_API_HMAC_SECRET", "");
    const init = { method: "POST", body: "{}" };
    await backendFetch(`${API}/orders`, init);
    expect(calls[0]!.init).toBe(init);
  });

  it("sends identical headers for the same public read at different times", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    await backendFetch(`${API}/products?page=1`, { next: { revalidate: 60 } } as RequestInit);
    const first = sent();
    vi.setSystemTime(new Date("2026-01-02T00:00:00Z"));
    incoming.headers = new Headers({ "x-real-ip": "198.51.100.1" });
    await backendFetch(`${API}/products?page=1`, { next: { revalidate: 60 } } as RequestInit);
    expect(sent()).toEqual(first);
    expect(Object.keys(first).sort()).toEqual(["X-Internal-Caller", "X-Internal-Signature"]);
    expect(calls[1]!.init).toMatchObject({ next: { revalidate: 60 } });
  });

  it("never reads the request headers for a public read (which would make the page dynamic)", async () => {
    incoming.error = new Error("must not be called");
    await expect(backendFetch(`${API}/categories/tree-view`)).resolves.toBeInstanceOf(Response);
  });

  it("signs a write for the visitor, over the exact body", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(1_766_000_000_000));
    await backendFetch(`${API}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"a":1}',
    });
    const headers = sent();
    expect(headers["X-Internal-Caller"]).toBe("visitor");
    expect(headers["X-Internal-Client-IP"]).toBe("203.0.113.7");
    expect(headers["content-type"]).toBe("application/json");
    expect(headers["X-Internal-Signature"]).toBe(
      sign(
        SECRET,
        canonicalString({
          timestamp: "1766000000",
          method: "POST",
          pathWithQuery: "/api/v1/orders",
          caller: "visitor",
          clientIp: "203.0.113.7",
          userAgent: "UA",
          requestId: "",
          body: '{"a":1}',
        }),
      ),
    );
  });

  it("signs a signed-in read as the visitor and keeps the token", async () => {
    await backendFetch(`${API}/products`, { headers: { Authorization: "Bearer t" } });
    expect(sent()["X-Internal-Caller"]).toBe("visitor");
    expect(sent().authorization).toBe("Bearer t");
  });

  it("judges a path by where it really goes, not by how it starts", async () => {
    await backendFetch(`${API}/products/slug/../../../admin/users`);
    expect(sent()["X-Internal-Caller"]).toBe("visitor");
  });

  it("signs as the storefront where there is no request to read (the proxy)", async () => {
    incoming.error = new Error("`headers` was called outside a request scope.");
    await backendFetch(`${API}/auth/refresh`, { method: "POST", body: "{}" });
    expect(sent()["X-Internal-Caller"]).toBe("service:web");
    expect(sent()["X-Internal-Timestamp"]).toMatch(/^\d+$/);
    expect(sent()["X-Internal-Client-IP"]).toBeUndefined();
  });

  it("lets Next's own errors through", async () => {
    incoming.error = Object.assign(new Error("dynamic"), { digest: "DYNAMIC_SERVER_USAGE" });
    await expect(backendFetch(`${API}/cart`)).rejects.toThrow("dynamic");
    expect(calls).toHaveLength(0);
  });

  it("refuses a body it cannot sign faithfully", async () => {
    await expect(
      backendFetch(`${API}/orders`, { method: "POST", body: new Uint8Array(1) }),
    ).rejects.toThrow(/only string/);
  });
});
