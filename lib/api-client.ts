import { authWithToken } from "@/auth";
import { getErrorMessage, parseRetryAfterHeader } from "@/lib/errors";
import { invalidateAfterWrite } from "@/lib/cache";
import type { ApiResponse, ApiClientError as ApiClientErrorType } from "@/types/api";
import { backendFetch } from "@/lib/backend-fetch";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

// Custom error class for API errors
export class ApiClientError extends Error implements ApiClientErrorType {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

interface RequestOptions extends RequestInit {
  requireAuth?: boolean;
  cookies?: string; // Allow passing cookies from client to server action
}

/**
 * Main API client for making requests to the backend
 * Uses NextAuth session for authentication
 */
export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const { requireAuth = false, headers = {}, ...restOptions } = options;

  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  // Add auth token from NextAuth session if required
  if (requireAuth) {
    const session = await authWithToken();

    // Check if session has error (token refresh failed or the backend revoked it)
    if (session?.error === "RefreshAccessTokenError" || session?.error === "SessionRevoked") {
      console.error("[API Client] Session has ended, redirecting to login");
      // Force client-side redirect to login
      if (typeof window !== "undefined") {
        // A full page load on purpose: it drops every piece of client state belonging to the ended session.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/login?error=SessionExpired";
      }
      throw new ApiClientError(401, "TOKEN_REVOKED", "Session ended, please login again");
    }

    // The login is fine, but no new access token could be fetched just now (spec 072 §4.15)
    if (session?.error === "RefreshUnavailable") {
      throw new ApiClientError(
        503,
        "SERVICE_UNAVAILABLE",
        "The shop's server did not answer. You are still signed in: please try again in a moment.",
      );
    }

    if (session?.accessToken) {
      requestHeaders["Authorization"] = `Bearer ${session.accessToken}`;
    } else {
      console.error("[API Client] No access token in session");
      throw new ApiClientError(401, "UNAUTHORIZED", "Not authenticated");
    }
  }

  try {
    const response = await backendFetch(`${API_URL}${endpoint}`, {
      ...restOptions,
      headers: requestHeaders,
    });

    // Parse defensively: error bodies are not guaranteed to be JSON (a rate
    // limiter or a proxy may reply with text/html). Reading the body as text
    // first prevents a SyntaxError that would otherwise be misreported below as
    // a network error, and keeps raw parser text out of the UI.
    const rawBody = await response.text();
    let data: ApiResponse<T> | null = null;
    if (rawBody) {
      try {
        data = JSON.parse(rawBody);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const isRateLimited = response.status === 429;

      const retryAfter = isRateLimited
        ? (parseRetryAfterHeader(response.headers.get("retry-after")) ??
          (data?.error?.details as { retryAfter?: number } | undefined)?.retryAfter)
        : undefined;

      // D2 (spec 041 §5.2c): surface a support correlation id so a failed payment
      // can be quoted in one line. The backend logs `req.id` but does not put it in
      // the error body yet, so prefer an echoed `X-Request-Id` header and fall back
      // to a body-supplied value. Kept in `details` rather than a new top-level
      // field so existing consumers (which read `details.retryAfter` / `details.field`)
      // are unaffected.
      const reference = response.headers.get("x-request-id") ?? data?.error?.reference ?? undefined;

      const details =
        data?.error?.details ?? (retryAfter !== undefined ? { retryAfter } : undefined);

      throw new ApiClientError(
        response.status,
        data?.error?.code || (isRateLimited ? "RATE_LIMIT_EXCEEDED" : "UNKNOWN_ERROR"),
        data?.message || getErrorMessage(isRateLimited ? "RATE_LIMIT_EXCEEDED" : undefined),
        reference !== undefined ? { ...(details ?? {}), reference } : details,
      );
    }

    if (!data) {
      throw new ApiClientError(
        response.status,
        "INVALID_RESPONSE",
        "The server returned an unexpected response. Please try again.",
      );
    }

    // Spec 047: a successful write clears the cached storefront data it affects (an admin edit,
    // an order moving stock). Reads and unrelated writes clear nothing — see lib/cache.ts.
    invalidateAfterWrite(endpoint, restOptions.method ?? "GET");

    return data;
  } catch (error) {
    if (error instanceof ApiClientError) {
      // Spec 050 §1: the backend revoked this session. In a server action we can
      // clear the Auth.js cookie here, so the next render is signed out instead of
      // retrying with a token that can never work again. A server component render
      // cannot mutate cookies — there the throw below is the signal.
      if (requireAuth && error.code === "TOKEN_REVOKED") {
        try {
          const { signOut } = await import("@/auth");
          await signOut({ redirect: false });
        } catch {
          // Read-only render context; nothing to clear here.
        }
      }
      throw error;
    }
    throw new ApiClientError(500, "NETWORK_ERROR", "Network error occurred");
  }
}
