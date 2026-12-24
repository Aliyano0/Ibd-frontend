import { backendFetch } from "@/lib/backend-fetch";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

/** How long logging out waits for the backend. The person is signed out of the browser either way. */
const TIMEOUT_MS = 4_000;

/**
 * Tells the backend that this login is over (spec 072 §4.9): its refresh token and access tokens stop working there.
 * Without it, logging out only clears the browser's cookie, and a copy of it would keep working for up to 7 days.
 * Never throws: a backend that does not answer must not keep somebody signed in.
 */
export async function endBackendSession(refreshToken: unknown): Promise<void> {
  if (typeof refreshToken !== "string" || !refreshToken) return;
  try {
    const response = await backendFetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`http_${response.status}`);
  } catch (error) {
    // Redacted (F2): a machine reason only, never the token
    console.error("[NextAuth] The backend session was not ended", {
      reason:
        error instanceof Error
          ? /^http_\d+$/.test(error.message)
            ? error.message
            : error.name
          : "unknown_error",
    });
  }
}
