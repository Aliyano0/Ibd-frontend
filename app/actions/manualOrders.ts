"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { getProducts } from "@/app/actions/products";
import type { ApiResponse, CreateManualOrderData, Order, Product } from "@/types/api";
import type { BasketQuote, QuoteRequest } from "@/types/quote";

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

/**
 * Price the lines the server prices on the manual-order screen: `POST /admin/orders/quote` (frontend spec 054 FE 5c,
 * backend spec 057 BE 3b). Staff only; the product or option may be one the shop has switched off. No order is made
 * and no stock is taken. The form sends the lines staff did not price by hand, plus kits, and no delivery method
 * (delivery depends on every line, hand-priced ones included, so the form works it out). The caller debounces:
 * quotes are rate limited (300 per 15 minutes per address).
 */
export async function quoteManualOrder(
  request: QuoteRequest,
): Promise<ApiResponse<{ quote: BasketQuote }>> {
  try {
    return await apiClient<{ quote: BasketQuote }>("/admin/orders/quote", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify({ items: request.items, kits: request.kits ?? [] }),
    });
  } catch (error: unknown) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}
