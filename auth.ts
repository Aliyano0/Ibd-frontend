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
export const { handlers, auth, signIn, signOut } = NextAuth(config);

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
