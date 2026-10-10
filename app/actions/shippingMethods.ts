'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type { ApiResponse, ShippingMethod } from '@/types/api';

/**
 * Get active shipping methods (public)
 */
export async function getShippingMethods(revalidate?: number): Promise<ApiResponse<{ shippingMethods: ShippingMethod[] }>> {
  try {
    const response = await apiClient<{ shippingMethods: ShippingMethod[] }>('/shipping-methods', {
      requireAuth: false,
      ...(revalidate ? { next: { revalidate } } : {}),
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
