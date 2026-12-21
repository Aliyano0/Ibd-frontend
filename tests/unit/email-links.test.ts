/**
 * Spec 059: the pages the shop's emails link to (backend spec 062) must exist and read what the link passes.
 * Emails already in an inbox keep these addresses, so moving one of these pages breaks them.
 */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(path, "utf8");

describe("pages linked from emails", () => {
  it.each([
    "app/page.tsx",
    "app/(protected)/verify-email/page.tsx",
    "app/(protected)/reset-password/page.tsx",
    "app/(protected)/user/orders/page.tsx",
    "app/(protected)/checkout/page.tsx",
    "app/track-order/page.tsx",
    "app/review/[token]/page.tsx",
    // `/products` (spec 072: `LIST_REWRITES`, checked in edge-rules.test.ts)
    "app/lists/shop/[collection]/[page]/page.tsx",
    "app/shipping-and-returns/page.tsx",
    "app/about/page.tsx",
    "app/admin/dashboard/page.tsx",
    "app/admin/orders/page.tsx",
    "app/admin/payment-verification/page.tsx",
  ])("%s exists", (page) => {
    expect(existsSync(page), page).toBe(true);
  });

  it.each([
    ["app/(protected)/verify-email/page.tsx", 'get("token")'],
    ["app/(protected)/reset-password/page.tsx", 'get("token")'],
    ["app/track-order/page.tsx", 'get("orderNumber")'],
    ["app/(protected)/checkout/CheckoutClient.tsx", 'get("resume")'],
    ["app/admin/orders/page.tsx", 'get("order")'],
  ])("%s reads %s from the link", (file, read) => {
    expect(source(file)).toContain(read);
  });

  it("has the section that Contact us points at", () => {
    expect(source("app/about/page.tsx")).toContain('id="contact"');
  });
});
