import { NextRequest, NextResponse } from "next/server";
import type { User } from "@/types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';


async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Check if accessing admin routes
  if (pathname.startsWith('/admin')) {
    // Quick cookie check for optimistic redirect
    const accessToken = request.cookies.get('accessToken')?.value;

    if (!accessToken) {
      // No token - redirect to login
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Verify user role with backend (secure check)
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });

      if (!response.ok) {
        // Invalid token - redirect to login
        return NextResponse.redirect(new URL('/login', request.url));
      }

      const data = await response.json();
      const user: User | null = data.success ? data.data : null;

      // Check if user has admin role
      if (!user || user.role !== 'ADMIN') {
        // Not an admin - redirect to home with error message
        const url = new URL('/', request.url);
        url.searchParams.set('error', 'unauthorized');
        return NextResponse.redirect(url);
      }

      // User is authenticated and is admin - allow access
      return NextResponse.next();
    } catch (error) {
      console.error('Auth proxy error:', error);
      // On error, redirect to login for safety
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export default proxy;



export const config = {
  matcher: [
    '/admin/:path*', // Protect all admin routes
  ],
};
