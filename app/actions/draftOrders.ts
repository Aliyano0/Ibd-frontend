'use server';

/**
 * Draft order server actions (Spec 023/039 — abandoned checkout recovery)
 */

import { auth } from '@/auth';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type {
  ApiResponse,
  CreateDraftOrderData,
  DraftOrderSaveResponse,
  DraftResumeResponse,
} from '@/types/api';

/**
 * Create/update a draft order (one active draft per identity, 72h expiry).
 * POST /api/orders/draft — called when the customer reaches the payment step.
 * Guests must include guestEmail; CSRF token/signature are forwarded for
 * guest requests (same pattern as guest order placement).
 */
export async function saveDraftOrder(
  data: CreateDraftOrderData,
  csrfToken?: string | null,
  csrfSignature?: string | null
): Promise<ApiResponse<DraftOrderSaveResponse>> {
  try {
    const session = await auth();
    const isGuest = !session?.user;

    const headers: Record<string, string> = {};
    if (isGuest && csrfToken && csrfSignature) {
      headers['X-XSRF-TOKEN'] = csrfToken;
      headers['X-XSRF-SIGNATURE'] = csrfSignature;
    }

    return await apiClient<DraftOrderSaveResponse>('/orders/draft', {
      method: 'POST',
      requireAuth: !isGuest,
      body: JSON.stringify(data),
      headers,
    });
  } catch (error: any) {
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
  token: string
): Promise<ApiResponse<DraftResumeResponse> & { expired?: boolean }> {
  try {
    return await apiClient<DraftResumeResponse>(`/orders/draft/${encodeURIComponent(token)}`, {
      requireAuth: false,
    });
  } catch (error: any) {
    // 410 Gone → the checkout shows the "link expired" banner + fresh start
    if (error instanceof ApiClientError && (error.statusCode === 410 || error.statusCode === 404)) {
      return {
        success: false,
        expired: true,
        message:
          error.statusCode === 410
            ? 'This checkout link has expired (links last 72 hours).'
            : 'This checkout link is no longer valid.',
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
