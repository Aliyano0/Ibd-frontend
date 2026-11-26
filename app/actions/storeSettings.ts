"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { CACHE_TAGS, cachedFetch } from "@/lib/cache";
import type { ApiResponse, StoreSettings } from "@/types/api";

/**
 * Which optional features are switched on, plus the numbers the storefront must show (spec 045 Phase 5 / backend 047).
 * Public and tiny. Cached for a day and cleared the moment Admin → Features saves (spec 047), so a
 * switch still reaches shoppers on their next page load.
 */
export async function getStoreSettings(): Promise<ApiResponse<StoreSettings>> {
  try {
    return await apiClient<StoreSettings>("/store-settings", {
      requireAuth: false,
      ...cachedFetch([CACHE_TAGS.storeSettings]),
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
