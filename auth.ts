import NextAuth, { type Session } from "next-auth";
import authConfig from "./auth.config";

const config = {
  ...authConfig,
  cookies: {
    sessionToken: {
      name: `ibd.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax" as const,
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
};

/** The session these give is the one the browser may see at `/api/auth/session`: who is signed in, without tokens */
export const { auth, signIn, signOut } = NextAuth(config);

/**
 * `/api/auth/*`. The one place whose answer always saves the session cookie, so the one place that may replace the
 * refresh token (spec 072 §4.10). `auth()` and `authWithToken()` cannot save it and never ask for a new one.
 */
export const { handlers } = NextAuth({
  ...config,
  callbacks: {
    ...config.callbacks,
    jwt: (params) => config.callbacks.jwt(params, true),
  },
});

const withToken = NextAuth({
  ...config,
  callbacks: {
    ...config.callbacks,
    async session(params) {
      const session = await config.callbacks.session(params);
      return { ...session, accessToken: params.token.accessToken };
    },
  },
});

/**
 * The session with the backend's access token, for calls to the backend (spec 072 §4.8). Same cookie, same refresh.
 * Server code only, and never return its answer from a server action: everything returned there reaches the browser.
 */
export const authWithToken = (): Promise<(Session & { accessToken?: string }) | null> =>
  withToken.auth();
