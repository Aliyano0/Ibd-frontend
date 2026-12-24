import { backendFetch } from "@/lib/backend-fetch";
import { thrownFields } from "@/lib/errors";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

/** What the backend says about the person who signed in with Google */
export interface GoogleSession {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; fullName: string; role: string; emailVerified?: boolean };
}

/**
 * Trades the one-time code of a Google sign-in for the session (spec 064), on the server: the tokens never pass
 * through the page, and the name and role come from the backend, not from the browser (spec 072 §4.8). Anything but a
 * clean answer is `null`: the code is spent or expired, and the visitor can start over.
 */
export async function exchangeGoogleCode(code: unknown): Promise<GoogleSession | null> {
  if (typeof code !== "string" || !code) return null;
  try {
    const response = await backendFetch(`${API_URL}/auth/oauth/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const { data } = (await response.json()) as { data?: Partial<GoogleSession> };
    if (
      typeof data?.accessToken !== "string" ||
      typeof data.refreshToken !== "string" ||
      typeof data.user?.id !== "string"
    )
      return null;
    return data as GoogleSession;
  } catch (error) {
    console.error("[Google OAuth] Error completing OAuth:", thrownFields(error).message);
    return null;
  }
}
