import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { CONTENT_SECURITY_POLICY, cspHeaderName } from "@/lib/csp";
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

  // 1. Old category addresses lead to the category's own page for good (spec 065 D8). Here and not in the page: its
  // loading screen is sent first, and a redirect after that is no longer a 308.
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

  // 2. Remove trailing slashes (except root)
  if (!isClientRouterRequest && nextUrl.pathname.endsWith("/") && nextUrl.pathname !== "/") {
    const url = nextUrl.clone();
    url.pathname = nextUrl.pathname.slice(0, -1);
    return NextResponse.redirect(url, { status: 301 });
  }

  // ─── Authentication & Authorization ─────────────────────────────

  const isAuthRoute = nextUrl.pathname === "/login" || nextUrl.pathname === "/register";
  const isProtectedRoute = nextUrl.pathname.startsWith("/user");
  const isAdminRoute = nextUrl.pathname.startsWith("/admin");

  // Spec 047 Phase 9: read the session only where a decision depends on it. The proxy runs on every
  // page request — including product pages served from Vercel's cache — and `auth()` decrypts the
  // session cookie and may run the token-refresh callback, whose result the proxy cannot save anyway
  // (the client's /api/auth/session call does that). Everywhere else the answer was unused.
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

  // ─── Security Headers ───────────────────────────────────────────

  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  // Spec 053 §3 — a review link is private; never leak its token as a Referer.
  response.headers.set(
    "Referrer-Policy",
    nextUrl.pathname.startsWith("/review/") ? "no-referrer" : "strict-origin-when-cross-origin",
  );

  // Content-Security-Policy (spec 041 §7.4 / §7.8) — the last item of the XPay hardening.
  // Report-only by default: the policy cannot block the payment element until a full staging run
  // (M1 + a 3DS2 M2) has been watched with zero violations. Set CSP_ENFORCE=true to send the
  // enforcing header. The directives and the two deliberate omissions are documented in lib/csp.ts.
  response.headers.set(cspHeaderName(process.env.CSP_ENFORCE === "true"), CONTENT_SECURITY_POLICY);

  return response;
}

export default proxy;

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)",
  ],
};
