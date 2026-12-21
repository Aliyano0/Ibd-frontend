/**
 * What happens to an address before any page runs (spec 072): which ones run the proxy, which internal page answers a
 * list, and which headers go out. Next.js's own matcher decides, as it does on the host. Every run of the proxy is billed,
 * for links loaded in advance too, so a wider matcher is a cost and a narrower one an open door: both fail here.
 */
import { describe, expect, it, vi } from "vitest";
import {
  unstable_doesMiddlewareMatch,
  unstable_getResponseFromNextConfig,
} from "next/experimental/testing/server";
import { CONTENT_SECURITY_POLICY, CSP_HEADER_REPORT_ONLY } from "@/lib/csp";
import { securityHeaderRules } from "@/lib/securityHeaders";
import { internalAddress } from "../listRoutes";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
const { config } = await import("@/proxy");

const site = "https://iqbalbookdepot.com";
const runsProxy = (address: string) =>
  unstable_doesMiddlewareMatch({ config, url: `${site}${address}`, nextConfig: {} });

describe("the proxy", () => {
  it.each([
    "/login",
    "/login?callbackUrl=%2Fuser",
    "/register",
    "/user",
    "/user/orders",
    "/user/orders/abc",
    "/admin",
    "/admin/orders?x=1",
    "/admin/products/new",
    "/products?category=pens",
    "/products?brand=dollar&category=Pens",
  ])("guards or redirects %s", (address) => expect(runsProxy(address)).toBe(true));

  it.each([
    "/",
    "/products",
    "/products?page=2",
    "/products?search=pen",
    "/category/pens",
    "/brand/dollar?page=2",
    "/product/gel-pen",
    "/cart",
    "/checkout",
    "/about",
    "/kits",
    "/review/abc",
    "/_vercel/speed-insights/script.js",
    "/api/auth/session",
  ])("does not run for %s", (address) => expect(runsProxy(address)).toBe(false));
});

describe("the page behind a list's address", () => {
  it.each([
    ["/products", "/lists/shop/all/1"],
    ["/products?utm_source=mail", "/lists/shop/all/1"],
    ["/products?page=2", "/lists/shop/all/2"],
    ["/products?page=0", "/lists/shop/all/1"],
    ["/products?page=two", "/lists/shop/all/1"],
    ["/products?page=123456", "/lists/shop/all/1"],
    ["/products?search=", "/lists/shop/all/1"],
    ["/products?collection=featured", "/lists/shop/featured/1"],
    ["/products?page=3&collection=new-arrivals", "/lists/shop/new-arrivals/3"],
    ["/products?collection=nope", "/lists/shop/all/1"],
    ["/products?search=pen", "/lists/filtered"],
    ["/products?brand=dollar&page=2", "/lists/filtered"],
    ["/products?collection=featured&category=pens&category=ink", "/lists/filtered"],
    ["/category/pens", "/lists/category/pens/1"],
    ["/category/pens?page=2", "/lists/category/pens/2"],
    ["/category/pens?brand=dollar", "/lists/filtered"],
    ["/brand/dollar", "/lists/brand/dollar/1"],
    ["/brand/dollar?page=2", "/lists/brand/dollar/2"],
    ["/brand/dollar?category=pens", "/lists/filtered"],
  ])("%s is %s", (address, internal) => expect(internalAddress(address)).toBe(internal));

  it.each(["/", "/product/pens", "/productsx", "/category", "/category/pens/more", "/about"])(
    "%s is left alone",
    (address) => expect(internalAddress(address)).toBeNull(),
  );
});

describe("security headers", () => {
  const headersOf = async (address: string) =>
    (
      await unstable_getResponseFromNextConfig({
        url: `${site}${address}`,
        nextConfig: { headers: async () => securityHeaderRules(false) },
      })
    ).headers;

  it.each(["/", "/products?page=2", "/checkout", "/admin/orders", "/product/gel-pen", "/user"])(
    "go out with %s",
    async (address) => {
      const headers = await headersOf(address);
      expect(headers.get("x-frame-options")).toBe("DENY");
      expect(headers.get("x-content-type-options")).toBe("nosniff");
      expect(headers.get("x-xss-protection")).toBe("1; mode=block");
      expect(headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      expect(headers.get(CSP_HEADER_REPORT_ONLY)).toBe(CONTENT_SECURITY_POLICY);
    },
  );

  it("never tell another site the token of a review link, and never store the page", async () => {
    const headers = await headersOf("/review/secret-token");
    expect(headers.get("referrer-policy")).toBe("no-referrer");
    expect(headers.get("cache-control")).toBe("no-store");
    expect(headers.get("x-frame-options")).toBe("DENY");
  });
});
