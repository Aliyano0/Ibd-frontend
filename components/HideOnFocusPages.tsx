"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Pages where the shopper is finishing one task, so the extra chrome (promo bar, category bar, footer) is left out. */
export const FOCUS_PAGE_PREFIXES = ["/checkout", "/login", "/register"] as const;

export function isFocusPage(pathname: string | null): boolean {
  return (
    !!pathname && FOCUS_PAGE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  );
}

/** Renders its children everywhere except on the focus pages (spec 045, Phase 3). */
export default function HideOnFocusPages({ children }: { children: ReactNode }) {
  return isFocusPage(usePathname()) ? null : <>{children}</>;
}
