"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type {
  ApiResponse,
  NewReviewLink,
  PaginationMeta,
  ReviewLinkListItem,
  ReviewLinkStatus,
} from "@/types/api";

/**
 * Review links made by staff (spec 074, backend spec 072). Never cached, and no shop cache is cleared: a link changes
 * nothing in the shop. The finished link is in one answer only, so it must not be logged here.
 */

const call = async <T>(endpoint: string, init: RequestInit = {}): Promise<ApiResponse<T>> => {
  try {
    return await apiClient<T>(endpoint, { ...init, requireAuth: true, cache: "no-store" });
  } catch (error) {
    const { message, error: detail } = handleApiError(error);
    return { success: false, message, error: detail, data: undefined };
  }
};

const orderLinkPath = (orderId: string) =>
  `/admin/orders/${encodeURIComponent(orderId)}/review-link`;

export async function getOrderReviewLink(orderId: string): Promise<ApiResponse<ReviewLinkStatus>> {
  return call(orderLinkPath(orderId));
}

export async function createOrderReviewLink(orderId: string): Promise<ApiResponse<NewReviewLink>> {
  return call(orderLinkPath(orderId), { method: "POST" });
}

/** Only these two fields go to the server: the customer's phone number stays in the browser (backend 072 §2). */
export async function createQuickReviewLink(data: {
  customerName: string;
  productIds: string[];
}): Promise<ApiResponse<NewReviewLink>> {
  const { customerName, productIds } = data;
  return call("/admin/review-links", {
    method: "POST",
    body: JSON.stringify({ customerName, productIds }),
  });
}

export async function getReviewLinks(
  page: number,
): Promise<ApiResponse<{ links: ReviewLinkListItem[]; pagination: PaginationMeta }>> {
  return call(`/admin/review-links?page=${page}&limit=20`);
}

export async function cancelReviewLink(id: string): Promise<ApiResponse<null>> {
  return call(`/admin/review-links/${encodeURIComponent(id)}`, { method: "DELETE" });
}
