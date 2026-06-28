import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      emailVerified: Date | null;
    } & DefaultSession["user"];
    accessToken: string;
    error?: string;
  }

  interface User {
    role: string;
    emailVerified: Date | null;
    accessToken: string;
    refreshToken: string;
    rememberMe?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken: string;
    refreshToken: string;
    accessTokenExpires: number;
    refreshTokenExpires: number;
    rememberMe: boolean;
    role: string;
    emailVerified: Date | null;
    error?: string;
  }
}
