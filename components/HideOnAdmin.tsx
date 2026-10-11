"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function isAdminPath(pathname: string | null): boolean {
  return !!pathname && (pathname === "/admin" || pathname.startsWith("/admin/"));
}

/**
 * Renders its children everywhere except inside /admin (spec 045 Phase 6).
 * The admin area has its own top bar and navigation, so the customer promo bar, header, category bar and footer
 * are left out entirely (not just hidden): they don't mount, so they don't fetch categories or load their code
 * for the owner. The pathname is known during the server render, so there is no flash of the shop header.
 */
export default function HideOnAdmin({ children }: { children: ReactNode }) {
  return isAdminPath(usePathname()) ? null : <>{children}</>;
}
