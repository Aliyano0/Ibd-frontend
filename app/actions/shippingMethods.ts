"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { CACHE_TAGS, cachedFetch } from "@/lib/cache";
import type { ApiResponse, ShippingMethod } from "@/types/api";

/**
 * Get active shipping methods (public).
 *
 * Cached for a day and cleared when an admin changes a shipping method (spec 047). The banner in the
 * root layout reads this on every page, so a shorter lifetime would make every cached page refresh
 * that often too.
 */
export async function getShippingMethods(): Promise<
  ApiResponse<{ shippingMethods: ShippingMethod[] }>
> {
  try {
    const response = await apiClient<{ shippingMethods: ShippingMethod[] }>("/shipping-methods", {
      requireAuth: false,
      ...cachedFetch([CACHE_TAGS.shipping]),
    });

    return response;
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
 * Get shipping method by ID
 */
export async function getShippingMethodById(id: string): Promise<ApiResponse<ShippingMethod>> {
  try {
    const response = await apiClient<ShippingMethod>(`/shipping-methods/${id}`, {
      requireAuth: false,
    });

    return response;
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
