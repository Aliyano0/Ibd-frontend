'use server';

/**
 * Payment server actions (Spec 023/039 — Bank Transfer)
 * All bank-transfer endpoints are handled here per the project rule:
 * "All the backend APIs must be handled in Next.js Server Actions."
 */

import { auth } from '@/auth';
import { apiClient } from '@/lib/api-client';
import { handleApiError, parseRetryAfterHeader } from '@/lib/errors';
import type {
  ApiResponse,
  PaymentAccountsResponse,
  ReceiptUploadResponse,
  ReceiptReUploadResponse,
  ReceiptThumbnailResponse,
} from '@/types/api';

// ─── Bank / Wallet Details ─────────────────────────────────────────────

/**
 * Get bank/wallet account details for the checkout payment step.
 * Public endpoint (backend caches 1h) — account numbers are never hardcoded client-side.
 */
export async function getPaymentAccounts(): Promise<ApiResponse<PaymentAccountsResponse>> {
  try {
    return await apiClient<PaymentAccountsResponse>('/payment/bank-details', {
      requireAuth: false,
    });
  } catch (error: any) {
    console.error('[SERVER ACTION] getPaymentAccounts error:', error);
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

// ─── Receipt Upload ────────────────────────────────────────────────────

/**
 * Pre-upload a payment receipt BEFORE order placement (guests allowed).
 * Forwards the multipart payload to POST /api/payment/receipts and returns
 * the opaque receiptToken that must be attached to the order.
 *
 * Auth is optional — an authenticated session token is attached when present,
 * guests upload anonymously. For guests the backend's `optionalCsrfProtection`
 * enforces the CSRF pair, which is forwarded as headers (the same pattern as
 * guest order placement / draft saving) because the server-side fetch does not
 * share the browser's cookie jar.
 */
export async function uploadPaymentReceipt(
  file: File,
  honeypot: string = '',
  csrfToken?: string | null,
  csrfSignature?: string | null
): Promise<ApiResponse<ReceiptUploadResponse>> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

  try {
    const formData = new FormData();
    formData.append('receipt', file);
    formData.append('_honeypot', honeypot);

    const headers: Record<string, string> = {};

    // Attach session token when available (guests upload without auth)
    const session = await auth();
    if (session?.accessToken) {
      headers['Authorization'] = `Bearer ${session.accessToken}`;
    } else if (csrfToken && csrfSignature) {
      // Guest upload — CSRF pair forwarded as headers (required by the backend)
      headers['X-XSRF-TOKEN'] = csrfToken;
      headers['X-XSRF-SIGNATURE'] = csrfSignature;
    }

    const response = await fetch(`${API_URL}/payment/receipts`, {
      method: 'POST',
      body: formData,
      headers,
    });

    // Parse defensively — the 429 rate-limit body (and some proxy errors) are not
    // JSON. Reading as text first means a raw SyntaxError can never surface in the
    // upload UI, and lets us map 429 → RATE_LIMIT_EXCEEDED with a retry window.
    const rawBody = await response.text();
    let data: any = null;
    if (rawBody) {
      try {
        data = JSON.parse(rawBody);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      if (response.status === 429) {
        const retryAfter =
          parseRetryAfterHeader(response.headers.get('retry-after')) ??
          data?.error?.details?.retryAfter;

        return {
          success: false,
          message: data?.message || 'Too many receipt uploads. Please try again later.',
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            details: retryAfter !== undefined ? { retryAfter } : undefined,
          },
        };
      }

      return {
        success: false,
        message: data?.message || 'Failed to upload receipt. Please try again.',
        error: {
          code: data?.error?.code || 'UPLOAD_FAILED',
          details: data?.error?.details,
        },
      };
    }

    if (!data) {
      return {
        success: false,
        message: 'The server returned an unexpected response. Please try again.',
        error: { code: 'UPLOAD_FAILED' },
      };
    }

    return data;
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
 * Re-upload a receipt after a payment rejection.
 * POST /api/orders/:orderId/receipt — ownership via JWT (authenticated) or
 * guestEmail match (guests), mirroring the track-order trust model.
 * Guests must also forward the CSRF pair as headers (optionalCsrfProtection).
 */
export async function reUploadOrderReceipt(
  orderId: string,
  receiptToken: string,
  guestEmail?: string,
  csrfToken?: string | null,
  csrfSignature?: string | null
): Promise<ApiResponse<ReceiptReUploadResponse>> {
  try {
    const session = await auth();
    const isGuest = !session?.user;

    const headers: Record<string, string> = {};
    if (isGuest && csrfToken && csrfSignature) {
      headers['X-XSRF-TOKEN'] = csrfToken;
      headers['X-XSRF-SIGNATURE'] = csrfSignature;
    }

    return await apiClient<ReceiptReUploadResponse>(`/orders/${orderId}/receipt`, {
      method: 'POST',
      requireAuth: !isGuest,
      body: JSON.stringify({
        receiptToken,
        ...(isGuest && guestEmail ? { guestEmail } : {}),
        _honeypot: '',
      }),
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
 * Get a short-TTL signed URL for the customer's own receipt preview.
 * GET /api/orders/:orderId/receipt/thumbnail — backend verifies ownership
 * (JWT or guest email); the signed URL is never cached client-side.
 */
export async function getReceiptThumbnail(
  orderId: string,
  guestEmail?: string
): Promise<ApiResponse<ReceiptThumbnailResponse>> {
  try {
    const session = await auth();
    const isGuest = !session?.user;

    const query = new URLSearchParams();
    if (isGuest && guestEmail) query.append('guestEmail', guestEmail);

    const endpoint = `/orders/${orderId}/receipt/thumbnail${query.toString() ? `?${query.toString()}` : ''}`;

    return await apiClient<ReceiptThumbnailResponse>(endpoint, {
      requireAuth: !isGuest,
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
