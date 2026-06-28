import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

// Login schema validation
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.coerce.boolean().optional().default(false),
});

export default {
  providers: [
    Credentials({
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

          const { email, password, rememberMe } = validatedFields.data;
          console.log('[NextAuth] Attempting login for:', email);

          // Call backend login API
          const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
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
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      // Initial sign in
      if (account && user) {
        return {
          ...token,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days
          refreshTokenExpires: Date.now() + (14 * 24 * 60 * 60 * 1000), // 14 days
          rememberMe: user.rememberMe,
          role: user.role,
          emailVerified: user.emailVerified,
        };
      }

      // Return previous token if the access token has not expired yet
      if (Date.now() < (token.accessTokenExpires as number)) {
        return token;
      }

      // Access token has expired, try to refresh it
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
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        refreshToken: token.refreshToken,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error('Failed to refresh token');
    }

    return {
      ...token,
      accessToken: data.data.accessToken,
      accessTokenExpires: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days
      // Keep the same refresh token unless backend provides a new one
      refreshToken: data.data.refreshToken || token.refreshToken,
    };
  } catch (error) {
    console.error('Error refreshing access token:', error);
    return {
      ...token,
      error: 'RefreshAccessTokenError',
    };
  }
}
