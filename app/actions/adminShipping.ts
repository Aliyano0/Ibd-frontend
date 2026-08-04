'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type { ApiResponse, ShippingMethod } from '@/types/api';

// ─── Get All Shipping Methods (Admin) ──────────────────────────

export async function getAllShippingMethodsAdmin(): Promise<ApiResponse<{ shippingMethods: ShippingMethod[] }>> {
  try {
    const response = await apiClient<{ shippingMethods: ShippingMethod[] }>('/shipping-methods/admin/all', {
      requireAuth: true,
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
