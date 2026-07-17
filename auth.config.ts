import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

/**
 * Decode JWT token to extract expiry time
 */
function decodeJWT(token: string): { exp?: number } {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('[NextAuth] Failed to decode JWT:', error);
    return {};
  }
}

/**
 * Get token expiry time in milliseconds
 * Adds a 5-minute buffer for proactive refresh
 */
function getTokenExpiry(token: string): number {
  const decoded = decodeJWT(token);
  if (decoded.exp) {
    // Convert exp (seconds) to milliseconds and subtract 5-minute buffer
    const REFRESH_BUFFER = 5 * 60 * 1000; // 5 minutes
    return (decoded.exp * 1000) - REFRESH_BUFFER;
  }
  // Fallback: assume 1 hour expiry with buffer
  return Date.now() + (55 * 60 * 1000);
}

// Login schema validation
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.coerce.boolean().optional().default(false),
  recaptchaToken: z.string().optional(),
});

export default {
  providers: [
    Credentials({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        rememberMe: { label: "Remember Me", type: "checkbox" },
      },
      async authorize(credentials) {
        try {
          console.log('[NextAuth] Authorize called with API_URL:', API_URL);

          // Validate credentials
          const validatedFields = loginSchema.safeParse(credentials);
          if (!validatedFields.success) {
            console.log('[NextAuth] Validation failed:', validatedFields.error);
            return null;
          }

          const { email, password, rememberMe, recaptchaToken } = validatedFields.data;
          console.log('[NextAuth] Attempting login for:', email);

          // Call backend login API with reCAPTCHA token
          const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, recaptchaToken }),
          });

          console.log('[NextAuth] Response status:', response.status);

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.log('[NextAuth] Login failed:', errorData);
            return null;
          }

          const data = await response.json();
          console.log('[NextAuth] Login response:', { success: data.success, hasUser: !!data.data?.user });

          if (!data.success || !data.data) {
            console.log('[NextAuth] Invalid response structure');
            return null;
          }

          const { user, accessToken, refreshToken } = data.data;

          // Debug: Decode and log token details
          const decoded = decodeJWT(accessToken);
          console.log('[NextAuth] Token decoded:', {
            exp: decoded.exp,
            expDate: decoded.exp ? new Date(decoded.exp * 1000).toISOString() : 'N/A',
            now: new Date().toISOString(),
            isExpired: decoded.exp ? decoded.exp * 1000 < Date.now() : 'unknown',
          });

          // Return user object with tokens
          // NextAuth will pass this to the jwt callback
          return {
            id: user.id,
            email: user.email,
            name: user.fullName,
            role: user.role,
            emailVerified: user.emailVerified ? new Date() : null,
            accessToken,
            refreshToken,
            rememberMe: rememberMe || false,
          };
        } catch (error) {
          console.error('[NextAuth] Auth error:', error);
          return null;
        }
      },
    }),
    Credentials({
      id: "google-oauth",
      name: "Google OAuth",
      credentials: {
        accessToken: { label: "Access Token", type: "text" },
        refreshToken: { label: "Refresh Token", type: "text" },
        userJson: { label: "User JSON", type: "text" },
      },
      async authorize(credentials) {
        try {
          console.log('[NextAuth] Google OAuth authorize called');

          if (!credentials?.accessToken || !credentials?.refreshToken || !credentials?.userJson) {
            console.log('[NextAuth] Missing required OAuth credentials');
            return null;
          }

          const user = JSON.parse(credentials.userJson as string);
          console.log('[NextAuth] Google OAuth user:', { id: user.id, email: user.email });

          // Decode and validate the access token
          const decoded = decodeJWT(credentials.accessToken as string);
          console.log('[NextAuth] Google OAuth token decoded:', {
            exp: decoded.exp,
            expDate: decoded.exp ? new Date(decoded.exp * 1000).toISOString() : 'N/A',
            now: new Date().toISOString(),
          });

          // Return user object with tokens for NextAuth session
          return {
            id: user.id,
            email: user.email,
            name: user.fullName,
            role: user.role,
            emailVerified: user.emailVerified ? new Date() : null,
            accessToken: credentials.accessToken as string,
            refreshToken: credentials.refreshToken as string,
            rememberMe: false, // Google OAuth sessions use default 7-day expiry
          };
        } catch (error) {
          console.error('[NextAuth] Google OAuth error:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      // Initial sign in
      if (account && user) {
        console.log('[NextAuth] Initial sign in, setting up tokens');
        const accessTokenExpires = getTokenExpiry(user.accessToken as string);
        console.log('[NextAuth] Access token expires at:', new Date(accessTokenExpires).toISOString());

        return {
          ...token,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires,
          rememberMe: user.rememberMe,
          role: user.role,
          emailVerified: user.emailVerified,
        };
      }

      // Return previous token if the access token has not expired yet
      const now = Date.now();
      const expiresAt = token.accessTokenExpires as number;

      if (now < expiresAt) {
        console.log('[NextAuth] Token still valid, expires in:', Math.round((expiresAt - now) / 1000 / 60), 'minutes');
        return token;
      }

      // Access token has expired or will expire soon, try to refresh it
      console.log('[NextAuth] Token expired or expiring soon, attempting refresh');
      return await refreshAccessToken(token);
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!;
        session.user.email = token.email!;
        session.user.name = token.name!;
        session.user.role = token.role as string;
        session.user.emailVerified = token.emailVerified as Date | null;
        session.accessToken = token.accessToken as string;
        session.error = token.error as string | undefined;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days (default)
  },
} satisfies NextAuthConfig;

/**
 * Refresh the access token using the refresh token
 */
async function refreshAccessToken(token: any) {
  try {
    console.log('[NextAuth] Attempting to refresh access token');

    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        refreshToken: token.refreshToken,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      console.error('[NextAuth] Token refresh failed:', data.message || response.statusText);
      throw new Error(data.message || 'Failed to refresh token');
    }

    const newAccessToken = data.data.accessToken;
    const newAccessTokenExpires = getTokenExpiry(newAccessToken);

    console.log('[NextAuth] Token refreshed successfully, new expiry:', new Date(newAccessTokenExpires).toISOString());

    return {
      ...token,
      accessToken: newAccessToken,
      accessTokenExpires: newAccessTokenExpires,
      // Keep the same refresh token unless backend provides a new one
      refreshToken: data.data.refreshToken || token.refreshToken,
      error: undefined, // Clear any previous errors
    };
  } catch (error) {
    console.error('[NextAuth] Error refreshing access token:', error);

    // Return token with error flag - this will force user to re-login
    return {
      ...token,
      error: 'RefreshAccessTokenError',
    };
  }
}
