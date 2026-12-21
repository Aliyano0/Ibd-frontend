import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { canOpenAdminPath, isStaffRole, STAFF_HOME } from "@/lib/adminAccess";
import { lowerCaseCategoryQuery } from "@/lib/productsUrl";
import { legacyCategoryTarget } from "@/lib/legacyCategories";

async function proxy(request: NextRequest) {
  const { nextUrl } = request;

  // ─── URL Normalization (SEO) ────────────────────────────────────

  // Only normalize plain browser navigations. Server actions (POST with a
  // `Next-Action` header) and client RSC requests must pass through untouched —
  // redirecting them breaks the response contract and the client throws
  // "An unexpected response was received from the server".
  const isClientRouterRequest =
    request.method !== "GET" || request.headers.has("RSC") || request.headers.has("Next-Action");

  // Old category addresses lead to the category's own page for good (spec 065 D8)
  if (!isClientRouterRequest && nextUrl.pathname === "/products") {
    const target = legacyCategoryTarget(nextUrl.searchParams);
    if (target !== null)
      return NextResponse.redirect(`${nextUrl.origin}${target}`, { status: 308 });
    // Several categories: lower case, so one list has one address
    // The other parameters (brand, search, collection) are kept (spec 049 §5)
    const query = lowerCaseCategoryQuery(nextUrl.searchParams);
    if (query !== null) {
      return NextResponse.redirect(`${nextUrl.origin}/products${query}`, { status: 301 });
    }
  }

  // ─── Authentication & Authorization ─────────────────────────────

  const isAuthRoute = nextUrl.pathname === "/login" || nextUrl.pathname === "/register";
  const isProtectedRoute = nextUrl.pathname.startsWith("/user");
  const isAdminRoute = nextUrl.pathname.startsWith("/admin");

  // Spec 047 Phase 9: read the session only where a decision depends on it. `auth()` decrypts the session cookie and
  // may run the token-refresh callback, whose result the proxy cannot save anyway (the client's /api/auth/session
  // call does that).
  const needsSession = isAuthRoute || isProtectedRoute || isAdminRoute;
  const session = needsSession ? await auth() : null;
  const isLoggedIn = !!session?.user;
  const role = session?.user?.role;

  // Redirect logged-in users away from auth pages
  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL("/", nextUrl));
  }

  // Protect user routes - require authentication
  if (isProtectedRoute && !isLoggedIn) {
    const callbackUrl = nextUrl.pathname + nextUrl.search;
    const loginUrl = new URL("/login", nextUrl);
    loginUrl.searchParams.set("callbackUrl", callbackUrl);
    return NextResponse.redirect(loginUrl);
  }

  // Protect admin routes - require authentication and admin role
  if (isAdminRoute) {
    if (!isLoggedIn) {
      const callbackUrl = nextUrl.pathname + nextUrl.search;
      const loginUrl = new URL("/login", nextUrl);
      loginUrl.searchParams.set("callbackUrl", callbackUrl);
      return NextResponse.redirect(loginUrl);
    }

    if (!isStaffRole(role)) {
      // Customers never see the admin area
      return NextResponse.redirect(new URL("/", nextUrl));
    }

    // A moderator opens only the pages their rights cover (spec 048); the backend enforces the same on every call
    if (!canOpenAdminPath(role, nextUrl.pathname)) {
      return NextResponse.redirect(new URL(STAFF_HOME, nextUrl));
    }
  }

  return NextResponse.next();
}

export default proxy;

/**
 * Only where a decision is made (spec 072 §4.1). The host bills every run as function time, before it looks in its cache,
 * and links loaded in advance count too: when this matched every page, one visit to the homepage ran it 31 times.
 * Security headers are in `lib/securityHeaders.ts`; Next.js itself removes trailing slashes.
 */
export const config = {
  matcher: [
    "/login",
    "/register",
    "/user/:path*",
    "/admin/:path*",
    // Old category addresses (spec 065 D8)
    { source: "/products", has: [{ type: "query", key: "category" }] },
  ],
};
