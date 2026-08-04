'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type { ApiResponse } from '@/types/api';

// ─── Promo Code Types ──────────────────────────────────────────

export interface PromoCode {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  maxDiscount?: number;
  minOrderValue?: number;
  usageLimit?: number;
  usageCount: number;
  perUserLimit?: number;
  startDate: string;
  endDate?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromoCodeStats {
  promoCode: PromoCode;
  totalDiscount: number;
  totalOrders: number;
  averageOrderValue: number;
}

export interface CreatePromoCodeData {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  maxDiscount?: number;
  minOrderValue?: number;
  usageLimit?: number;
  perUserLimit?: number;
  startDate: string;
  endDate?: string;
  isActive?: boolean;
}

export interface UpdatePromoCodeData {
  code?: string;
  discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue?: number;
  maxDiscount?: number;
  minOrderValue?: number;
  usageLimit?: number;
  perUserLimit?: number;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}

// ─── Get All Promo Codes ───────────────────────────────────────

export async function getAllPromoCodes(): Promise<ApiResponse<{ promoCodes: PromoCode[] }>> {
  try {
    const response = await apiClient<{ promoCodes: PromoCode[] }>('/admin/promo-codes', {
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

// ─── Get Promo Code Stats ──────────────────────────────────────

export async function getPromoCodeStats(id: string): Promise<ApiResponse<PromoCodeStats>> {
  try {
    const response = await apiClient<PromoCodeStats>(`/admin/promo-codes/${id}/stats`, {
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

// ─── Create Promo Code ─────────────────────────────────────────

export async function createPromoCode(
  data: CreatePromoCodeData
): Promise<ApiResponse<PromoCode>> {
  try {
    const response = await apiClient<PromoCode>('/admin/promo-codes', {
      method: 'POST',
      requireAuth: true,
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

// ─── Update Promo Code ─────────────────────────────────────────

export async function updatePromoCode(
  id: string,
  data: UpdatePromoCodeData
): Promise<ApiResponse<PromoCode>> {
  try {
    const response = await apiClient<PromoCode>(`/admin/promo-codes/${id}`, {
      method: 'PUT',
      requireAuth: true,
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

// ─── Delete Promo Code ─────────────────────────────────────────

export async function deletePromoCode(id: string): Promise<ApiResponse<void>> {
  try {
    const response = await apiClient<void>(`/admin/promo-codes/${id}`, {
      method: 'DELETE',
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
