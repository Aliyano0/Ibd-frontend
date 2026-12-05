"use server";

/**
 * Draft order server actions (Spec 023/039 — abandoned checkout recovery)
 */

import { auth } from "@/auth";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type {
  ApiResponse,
  CreateDraftOrderData,
  DraftOrderSaveResponse,
  DraftResumeResponse,
} from "@/types/api";

/**
 * Create/update a draft order (one active draft per identity, 72h expiry).
 * POST /api/orders/draft — called when the customer reaches the payment step.
 * Guests must include guestEmail; CSRF token/signature are forwarded for
 * guest requests (same pattern as guest order placement).
 */
export async function saveDraftOrder(
  data: CreateDraftOrderData,
  csrfToken?: string | null,
  csrfSignature?: string | null,
): Promise<ApiResponse<DraftOrderSaveResponse>> {
  try {
    const session = await auth();
    const isGuest = !session?.user;

    const headers: Record<string, string> = {};
    if (isGuest && csrfToken && csrfSignature) {
      headers["X-XSRF-TOKEN"] = csrfToken;
      headers["X-XSRF-SIGNATURE"] = csrfSignature;
    }

    return await apiClient<DraftOrderSaveResponse>("/orders/draft", {
      method: "POST",
      requireAuth: !isGuest,
      body: JSON.stringify(data),
      headers,
    });
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

/**
 * Resume a draft order by resume token.
 * GET /api/orders/draft/:token — returns the draft plus server-side
 * revalidated totals and a change report. Expired links yield 410 (or 404).
 */
export async function resumeDraftOrder(
  token: string,
): Promise<ApiResponse<DraftResumeResponse> & { expired?: boolean }> {
  try {
    return await apiClient<DraftResumeResponse>(`/orders/draft/${encodeURIComponent(token)}`, {
      requireAuth: false,
    });
  } catch (error) {
    // 410 Gone → the checkout shows the "link expired" banner + fresh start
    if (error instanceof ApiClientError && (error.statusCode === 410 || error.statusCode === 404)) {
      return {
        success: false,
        expired: true,
        message:
          error.statusCode === 410
            ? "This checkout link has expired (links last 72 hours)."
            : "This checkout link is no longer valid.",
        data: undefined,
      };
    }

    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

/**
 * "Continue as guest" on a checkout saved on an account, for someone holding its link who cannot sign in (spec 055
 * §21). The backend turns it into a guest checkout under the account's email; the link stays the same.
 */
export async function continueDraftAsGuest(
  token: string,
): Promise<ApiResponse<null> & { expired?: boolean }> {
  try {
    return await apiClient<null>(`/orders/draft/${encodeURIComponent(token)}/continue-as-guest`, {
      method: "POST",
      requireAuth: false,
    });
  } catch (error) {
    if (error instanceof ApiClientError && error.statusCode === 410) {
      return {
        success: false,
        expired: true,
        message: "This checkout link has expired (links last 72 hours).",
        data: null,
      };
    }

    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: null,
    };
  }
}

/**
 * Ask the backend to email a fresh resume link for a guest's saved checkout
 * (Spec 040 §7).
 *
 * The backend answers the same generic message whether or not a draft exists, so
 * this cannot be used to test which addresses have an active saved checkout —
 * callers must present that response as-is rather than as a success/failure.
 */
export async function sendDraftLink(email: string): Promise<ApiResponse<null>> {
  try {
    return await apiClient<null>("/orders/draft/send-link", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: null,
    };
  }
}
