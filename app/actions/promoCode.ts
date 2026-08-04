'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type {
  ApiResponse,
  PromoCodeValidationResult,
  ValidatePromoCodeData,
} from '@/types/api';

/**
 * Validate promo code with backend
 */
export async function validatePromoCode(
  data: ValidatePromoCodeData
): Promise<ApiResponse<PromoCodeValidationResult>> {
  try {
    const response = await apiClient<PromoCodeValidationResult>('/promo-codes/validate', {
      method: 'POST',
      requireAuth: false,
      body: JSON.stringify(data),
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
