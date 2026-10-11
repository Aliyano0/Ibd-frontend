'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type { ApiResponse, StoreSettings } from '@/types/api';

/**
 * Which optional features are switched on, plus the numbers the storefront must show (spec 045 Phase 5 / backend 047).
 * Public, tiny, cached for 30 seconds — a switch flipped in Admin → Features reaches shoppers within a minute.
 */
export async function getStoreSettings(): Promise<ApiResponse<StoreSettings>> {
  try {
    return await apiClient<StoreSettings>('/store-settings', {
      requireAuth: false,
      next: { revalidate: 30 },
    });
  } catch (error: unknown) {
    const errorResponse = handleApiError(error);
    return { success: false, message: errorResponse.message, error: errorResponse.error, data: undefined };
  }
}
