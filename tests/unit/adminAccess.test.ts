import { describe, it, expect } from "vitest";
import { canOpenAdminPath, isStaffRole } from "@/lib/adminAccess";

describe("isStaffRole", () => {
  it("admin and moderator only", () => {
    expect(isStaffRole("ADMIN")).toBe(true);
    expect(isStaffRole("MODERATOR")).toBe(true);
    expect(isStaffRole("USER")).toBe(false);
    expect(isStaffRole(undefined)).toBe(false);
    expect(isStaffRole(null)).toBe(false);
  });
});

describe("canOpenAdminPath", () => {
  const adminPages = [
    "/admin/users",
    "/admin/features",
    "/admin/reports", // spec 062: customers' e-mail and phone
    "/admin/shipping-methods",
    "/admin/promo-codes",
    "/admin/deals", // spec 054: prices are the owner's call
    "/admin/categories",
    "/admin/products/new",
    "/admin/products/abc123",
  ];
  const moderatorPages = [
    "/admin/dashboard",
    "/admin/orders",
    "/admin/orders/new",
    "/admin/payment-verification",
    "/admin/products",
    "/admin/products/",
  ];

  it("an admin opens everything", () => {
    for (const p of [...adminPages, ...moderatorPages])
      expect(canOpenAdminPath("ADMIN", p)).toBe(true);
  });
  it("a moderator opens the dashboard, orders, payment verification and the product list", () => {
    for (const p of moderatorPages) expect(canOpenAdminPath("MODERATOR", p)).toBe(true);
  });
  it("a moderator cannot open user, settings, shipping, promo, category or product-edit pages", () => {
    for (const p of adminPages) expect(canOpenAdminPath("MODERATOR", p)).toBe(false);
  });
  it("look-alike paths do not slip through", () => {
    expect(canOpenAdminPath("MODERATOR", "/admin/ordersx")).toBe(false);
    expect(canOpenAdminPath("MODERATOR", "/admin/orders/../users")).toBe(false);
    expect(canOpenAdminPath("MODERATOR", "/admin/products/new")).toBe(false);
  });
  it("a customer or visitor opens nothing", () => {
    expect(canOpenAdminPath("USER", "/admin/dashboard")).toBe(false);
    expect(canOpenAdminPath(undefined, "/admin/dashboard")).toBe(false);
  });
});
