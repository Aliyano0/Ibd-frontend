"use server";

/**
 * Admin payment verification server actions (Spec 023/039)
 */

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type {
  ApiResponse,
  PaginationParams,
  PendingVerificationResponse,
  VerifyPaymentResult,
  VerificationHistoryFilters,
  VerificationHistoryResponse,
} from "@/types/api";

/**
 * Get bank-transfer orders awaiting payment verification (admin).
 * Signed receipt URLs are regenerated on every fetch (1h TTL) — never cached client-side.
 */
export async function getPendingVerifications(
  filters: PaginationParams & {
    sortBy?: "newest" | "oldest" | "amount";
    timeRange?: "all" | "today" | "week" | "month";
  } = {},
): Promise<ApiResponse<PendingVerificationResponse>> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/admin/orders/pending-verification${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    return await apiClient<PendingVerificationResponse>(endpoint, { requireAuth: true });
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
 * Approve or reject a bank-transfer payment (admin).
 * Reject requires a rejectionReason (backend enforces).
 */
export async function verifyOrderPayment(
  orderId: string,
  data: { approved: boolean; rejectionReason?: string },
): Promise<ApiResponse<VerifyPaymentResult>> {
  try {
    return await apiClient<VerifyPaymentResult>(`/admin/orders/${orderId}/verify-payment`, {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify(data),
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
 * Verification history (admin) — approved and rejected bank-transfer payments.
 */
export async function getVerificationHistory(
  filters: VerificationHistoryFilters = {},
): Promise<ApiResponse<VerificationHistoryResponse>> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/admin/orders/verification-history${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    return await apiClient<VerificationHistoryResponse>(endpoint, { requireAuth: true });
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
