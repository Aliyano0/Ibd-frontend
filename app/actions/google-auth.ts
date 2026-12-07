"use server";

import type { User } from "@/types/api";
import { backendFetch } from "@/lib/backend-fetch";
import { thrownFields } from "@/lib/errors";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

const GOOGLE_SIGN_IN_FAILED = "Authentication failed. Please try signing in again.";

export interface GoogleOAuthResult {
  success: boolean;
  error?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: Partial<User>;
  /** The path the visitor started from, as the backend checked it (spec 059 D-04). */
  returnTo?: string;
}

/**
 * Spec 064: complete a Google sign-in by trading the one-time code from the address for the session.
 *
 * The backend's callback runs on another host than this storefront, so it cannot hand the tokens over in cookies (a
 * browser sends a cookie only to the host that set it). It sends the browser here with a short-lived, single-use code
 * instead; this server action, which holds the request signature, exchanges it. Anything but a clean answer reads as
 * "try again": the code is spent or expired, and the visitor can start over.
 */
export async function completeGoogleOAuth(code: string | null): Promise<GoogleOAuthResult> {
  if (!code) return { success: false, error: GOOGLE_SIGN_IN_FAILED };

  try {
    const response = await backendFetch(`${API_URL}/auth/oauth/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    if (!response.ok) return { success: false, error: GOOGLE_SIGN_IN_FAILED };

    const body = (await response.json()) as {
      data?: {
        accessToken?: unknown;
        refreshToken?: unknown;
        user?: unknown;
        returnTo?: unknown;
      };
    };
    const { accessToken, refreshToken, user, returnTo } = body.data ?? {};
    if (
      typeof accessToken !== "string" ||
      typeof refreshToken !== "string" ||
      typeof user !== "object" ||
      user === null
    ) {
      return { success: false, error: GOOGLE_SIGN_IN_FAILED };
    }

    return {
      success: true,
      accessToken,
      refreshToken,
      user: user as Partial<User>,
      returnTo: typeof returnTo === "string" ? returnTo : undefined,
    };
  } catch (error) {
    console.error("[Google OAuth] Error completing OAuth:", thrownFields(error).message);
    return { success: false, error: GOOGLE_SIGN_IN_FAILED };
  }
}
