"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { getProducts } from "@/app/actions/products";
import type { ApiResponse, CreateManualOrderData, Order, Product } from "@/types/api";

/**
 * Manual orders (spec 051, backend 054). Every call is staff-only on the backend; the admin
 * screens reach them through these Server Actions, never from the browser.
 */

/**
 * Create a staff manual order. The `Idempotency-Key` is required by the backend: the same key
 * and body returns the order that was already saved instead of taking stock twice.
 */
export async function createManualOrder(
  data: CreateManualOrderData,
  idempotencyKey: string,
): Promise<ApiResponse<Order>> {
  try {
    return await apiClient<Order>("/admin/orders", {
      method: "POST",
      requireAuth: true,
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(data),
    });
  } catch (error: unknown) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    } as ApiResponse<Order>;
  }
}

/**
 * Product search for the item picker. `includeInactive` makes the backend answer with the staff
 * catalogue (hidden products included) and requires the staff token; a visitor cannot ask for it.
 */
export async function searchStaffCatalogue(
  query: string,
): Promise<ApiResponse<{ products: Product[]; pagination: unknown }>> {
  return getProducts({ search: query.trim(), limit: 20, includeInactive: true });
}
