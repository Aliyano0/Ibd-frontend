import { NextRequest, NextResponse } from "next/server";
import { auth } from '@/auth';

async function proxy(request: NextRequest) {
  const { nextUrl } = request;
  const session = await auth();
  const isLoggedIn = !!session?.user;
  const isAdmin = session?.user?.role === 'ADMIN';

  const isAuthRoute = nextUrl.pathname === '/login' || nextUrl.pathname === '/register';
  const isProtectedRoute = nextUrl.pathname.startsWith('/user') ||
                           nextUrl.pathname.startsWith('/cart') ||
                           nextUrl.pathname.startsWith('/checkout');
  const isAdminRoute = nextUrl.pathname.startsWith('/admin');

  // Redirect logged-in users away from auth pages
  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL('/', nextUrl));
  }

  // Protect user routes - require authentication
  if (isProtectedRoute && !isLoggedIn) {
    const callbackUrl = nextUrl.pathname + nextUrl.search;
    const loginUrl = new URL('/login', nextUrl);
    loginUrl.searchParams.set('callbackUrl', callbackUrl);
    return NextResponse.redirect(loginUrl);
  }

  // Protect admin routes - require authentication and admin role
  if (isAdminRoute) {
    if (!isLoggedIn) {
      const callbackUrl = nextUrl.pathname + nextUrl.search;
      const loginUrl = new URL('/login', nextUrl);
      loginUrl.searchParams.set('callbackUrl', callbackUrl);
      return NextResponse.redirect(loginUrl);
    }

    if (!isAdmin) {
      // Redirect non-admin users to home page
      return NextResponse.redirect(new URL('/', nextUrl));
    }
  }

  return NextResponse.next();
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
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)',
  ],
};

