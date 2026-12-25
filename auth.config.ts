import type { NextAuthConfig } from "next-auth";
import { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { backendFetch } from "@/lib/backend-fetch";
import { endBackendSession } from "@/lib/endBackendSession";
import { exchangeGoogleCode } from "@/lib/googleExchange";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

/**
 * Dev-only diagnostic trace (spec 041 F2).
 *
 * `authorize`, the `jwt` callback and `refreshAccessToken` previously logged flow
 * steps, decoded token expiry, response shapes and the signing-in user's email on
 * every request — in production as well. That put auth-flow metadata in the browser
 * console, buried real errors in noise, and left a small disclosure surface that
 * matters more now that a payment element runs on the checkout page.
 *
 * Use this for anything diagnostic. It is silent in production, must never be given
 * token material or customer PII (an email address counts), and genuine failures keep
 * using a redacted `console.error` so they still surface in production logs.
 */
const trace = (...args: unknown[]): void => {
  if (process.env.NODE_ENV !== "production") {
    console.log("[NextAuth]", ...args);
  }
};

/**
 * Decode JWT token to extract expiry time
 */
function decodeJWT(token: string): { exp?: number } {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    return JSON.parse(jsonPayload);
  } catch {
    // No raw error and no payload (F2): decodeJWT runs on every refresh, and the
    // thrown error's message can contain the malformed token itself.
    console.error("[NextAuth] Failed to decode JWT", { reason: "malformed_token" });
    return {};
  }
}

/** An access token is renewed this long before it runs out */
const REFRESH_BUFFER = 5 * 60 * 1000;

/**
 * Get token expiry time in milliseconds
 * Adds a 5-minute buffer for proactive refresh
 */
function getTokenExpiry(token: string): number {
  const decoded = decodeJWT(token);
  if (decoded.exp) {
    // Convert exp (seconds) to milliseconds and subtract 5-minute buffer
    return decoded.exp * 1000 - REFRESH_BUFFER;
  }
  // Fallback: assume 1 hour expiry with buffer
  return Date.now() + 55 * 60 * 1000;
}

/** Whether the login itself is over: 7 days after signing in, or 30 with "Remember me". The refresh token ends with it. */
function loginIsOver(refreshToken: unknown): boolean {
  if (typeof refreshToken !== "string") return false;
  const { exp } = decodeJWT(refreshToken);
  return exp !== undefined && exp * 1000 <= Date.now();
}

// Login schema validation
const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
  // Auth.js sends the form as text, and as a boolean the text "false" would count as yes
  rememberMe: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((value) => value === true || value === "true"),
});

export default {
  // Trust the incoming Host / X-Forwarded-Host when building callback and redirect URLs.
  //
  // Without this, next-auth v5 throws `UntrustedHost` the moment it cannot confirm the
  // host itself, and it CANNOT confirm it in production here: the only URL it had to
  // check against was `NEXTAUTH_URL`, the v4 variable name, which v5 does not read
  // (v5 uses AUTH_URL). With no AUTH_URL and no trustHost, every session-touching route
  // in production fails. `next dev` masked this because next-auth trusts the host
  // automatically when NODE_ENV !== "production" — the classic "works on dev, dies on
  // start" signature. Setting it in code rather than an env var means it also holds on
  // Vercel, where AUTH_URL is deployment-specific and easy to leave unset.
  //
  // Safe to trust: the request is served by our own Next.js server, and this only
  // affects how NextAuth derives its own callback URLs.
  trustHost: true,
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
          // Validate credentials
          const validatedFields = loginSchema.safeParse(credentials);
          if (!validatedFields.success) {
            // Zod issues name the offending fields but never their values, so this
            // stays safe to log; no `console.log` (F2).
            console.error("[NextAuth] Credentials validation failed", {
              reason: "invalid_input",
            });
            return null;
          }

          const { email, password, rememberMe } = validatedFields.data;

          // Call backend login API
          const response = await backendFetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, rememberMe }),
          });

          if (!response.ok) {
            // Redacted (F2): the backend message is a safe machine reason, but the
            // typed email address is PII and never leaves this function.
            const errorData = await response.json().catch(() => ({}));

            // Spec 050 §2: a rate-limited login must show the wait time from
            // `details.retryAfter`, not "invalid password". The code carries the
            // seconds so the login page can render the window; it is not secret.
            if (response.status === 429) {
              const retryAfter = Number(errorData?.error?.details?.retryAfter);
              const seconds =
                Number.isFinite(retryAfter) && retryAfter > 0 ? Math.ceil(retryAfter) : 900;
              const rateLimited = new CredentialsSignin();
              rateLimited.code = `rate_limit_${seconds}`;
              throw rateLimited;
            }

            // The password was right, but the address was never confirmed. The login page then offers the email again.
            if (/verify your email/i.test(errorData?.message ?? "")) {
              const unverified = new CredentialsSignin();
              unverified.code = "email_not_verified";
              throw unverified;
            }

            console.error("[NextAuth] Login rejected", {
              reason: errorData?.message || `http_${response.status}`,
            });
            return null;
          }

          const data = await response.json();

          if (!data.success || !data.data) {
            console.error("[NextAuth] Login response malformed", {
              reason: "invalid_response_shape",
            });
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
            rememberMe,
          };
        } catch (error) {
          // A deliberate CredentialsSignin (the rate-limit code above) must reach
          // the caller; the generic catch below would turn it into "invalid login".
          if (error instanceof CredentialsSignin) throw error;
          // Redacted (F2): never log the credential payload or the thrown error's
          // message, which can echo the request body.
          console.error("[NextAuth] Auth error", {
            reason: error instanceof Error ? error.name : "unknown_error",
          });
          return null;
        }
      },
    }),
    Credentials({
      id: "google-oauth",
      name: "Google OAuth",
      credentials: {
        code: { label: "One-time code", type: "text" },
      },
      async authorize(credentials) {
        try {
          const google = await exchangeGoogleCode(credentials?.code);
          if (!google) {
            console.error("[NextAuth] Google sign-in refused", { reason: "code_not_exchanged" });
            return null;
          }
          const { user, accessToken, refreshToken } = google;

          // Return user object with tokens for NextAuth session
          return {
            id: user.id,
            email: user.email,
            name: user.fullName,
            role: user.role,
            emailVerified: user.emailVerified ? new Date() : null,
            accessToken,
            refreshToken,
            rememberMe: false, // Google OAuth sessions use default 7-day expiry
          };
        } catch (error) {
          // Redacted (F2): no email, no token material.
          console.error("[NextAuth] Google OAuth error", {
            reason: error instanceof Error ? error.name : "unknown_error",
          });
          return null;
        }
      },
    }),
  ],
  callbacks: {
    /** `rotate`: see `refreshAccessToken`. Auth.js itself never passes it; `handlers` in `auth.ts` does. */
    async jwt({ token, user, account }, rotate: boolean = false) {
      // Initial sign in
      if (account && user) {
        const accessTokenExpires = getTokenExpiry(user.accessToken as string);
        trace("initial sign in; tokens stored");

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

      // Signed out without a message, as when the cookie runs out: nothing went wrong
      if (loginIsOver(token.refreshToken)) return null;

      // Return previous token if the access token has not expired yet
      const now = Date.now();
      const expiresAt = token.accessTokenExpires as number;

      if (now < expiresAt) {
        // Expiry values are deliberately not traced (F2): they are auth-flow
        // metadata that used to be written to the console in production.
        return token;
      }

      // Access token has expired or will expire soon, try to refresh it
      trace("access token expired or expiring soon; refreshing");
      return await refreshAccessToken(token, rotate);
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!;
        session.user.email = token.email!;
        session.user.name = token.name!;
        session.user.role = token.role as string;
        session.user.emailVerified = token.emailVerified as Date | null;
        // Never a token here: this is what the browser receives (spec 072 §4.8). The server uses `authWithToken`
        session.error = token.error as string | undefined;
      }
      return session;
    },
  },
  events: {
    // Every way of signing out ends here: the menu buttons, the account page and the server's own `signOut`
    async signOut(message) {
      if ("token" in message) await endBackendSession(message.token?.refreshToken);
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    // The cookie of a "Remember me" login. A shorter login ends by `loginIsOver`
    maxAge: 30 * 24 * 60 * 60,
  },
} satisfies NextAuthConfig;

/** The backend answered that this login is over. Any other failure says nothing about the login. */
class LoginEnded extends Error {}

/**
 * Refresh the access token using the refresh token.
 *
 * Only a 401 ends the login (spec 072 §4.15). No answer, a 429 or a database that is waking up is tried again at the
 * next read: the refresh starts 5 minutes early, so the old access token usually still works.
 *
 * `rotate` also replaces the refresh token (spec 072 §4.10). Only `/api/auth/session` may ask for that: its answer saves
 * the session cookie. Pages, server actions and the proxy read the session without saving it, and a new token that is
 * not saved is lost.
 */
async function refreshAccessToken<T extends Record<string, unknown>>(token: T, rotate: boolean) {
  try {
    trace("refreshing access token");

    const response = await backendFetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refreshToken: token.refreshToken,
        ...(rotate ? { rotate: true } : {}),
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.success) {
      // Spec 050 §1: the backend ended this session (logout-all, password
      // change/reset, role change, deactivation). That is not a transient refresh
      // failure, so mark it distinctly and let the session handler sign out once.
      if (response.status === 401 && data?.error?.code === "TOKEN_REVOKED") {
        return { ...token, error: "SessionRevoked" };
      }
      // Thrown and logged once by the catch below (F2) — the old code logged here
      // *and* in the catch, doubling every refresh failure in the console.
      const reason = data.message || `Failed to refresh token (http_${response.status})`;
      throw response.status === 401 ? new LoginEnded(reason) : new Error(reason);
    }

    const newAccessToken = data.data.accessToken;
    const newAccessTokenExpires = getTokenExpiry(newAccessToken);

    return {
      ...token,
      accessToken: newAccessToken,
      accessTokenExpires: newAccessTokenExpires,
      // Kept unless the backend gives a new one, which it does only when asked to rotate
      refreshToken: data.data.refreshToken || token.refreshToken,
      error: undefined, // Clear any previous errors
    };
  } catch (error) {
    // Single redacted error (F2): a machine reason only — never the refresh token,
    // the new access token or the expiry.
    console.error("[NextAuth] Token refresh failed", {
      reason: error instanceof Error ? error.message : "unknown_error",
    });

    if (error instanceof LoginEnded) return { ...token, error: "RefreshAccessTokenError" };

    const stillWorks = Date.now() < (token.accessTokenExpires as number) + REFRESH_BUFFER;
    return { ...token, error: stillWorks ? undefined : "RefreshUnavailable" };
  }
}
