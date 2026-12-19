/**
 * Who may open which admin page (spec 045 Phase 6 / backend spec 048).
 *
 * ADMIN opens everything. MODERATOR opens only what their server-side rights cover: the dashboard, orders,
 * payment verification and the product *list* (view only — adding or editing a product is admin-only). This is
 * a convenience for the navigation and an early redirect; the backend refuses the same calls with 403 regardless.
 */
export type AppRole = "USER" | "ADMIN" | "MODERATOR" | string | null | undefined;

/** `/admin` and everything under it: the staff area (spec 045 Phase 6). */
export function isAdminPath(pathname: string | null | undefined): boolean {
  return !!pathname && (pathname === "/admin" || pathname.startsWith("/admin/"));
}

export const isStaffRole = (role: AppRole): boolean => role === "ADMIN" || role === "MODERATOR";

const MODERATOR_PAGES = [
  "/admin/dashboard",
  "/admin/orders",
  // Entering a manual order is part of a moderator's job (spec 051); price/fee/discount changes stay admin-only.
  "/admin/orders/new",
  "/admin/payment-verification",
  "/admin/products",
] as const;

export function canOpenAdminPath(role: AppRole, pathname: string): boolean {
  if (role === "ADMIN") return true;
  if (role !== "MODERATOR") return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  // '/admin/products' exactly: '/admin/products/new' and '/admin/products/<id>' (the edit forms) are admin-only
  return MODERATOR_PAGES.includes(path as (typeof MODERATOR_PAGES)[number]);
}

/** Where a moderator lands when they try a page that is not theirs. */
export const STAFF_HOME = "/admin/dashboard";
