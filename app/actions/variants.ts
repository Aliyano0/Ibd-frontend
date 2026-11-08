'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import { CACHE_TAGS, cachedFetch } from '@/lib/cache';
import type { ApiResponse, ProductVariant } from '@/types/api';

/**
 * Get all variants for a product
 */
export async function getProductVariants(
  productId: string,
  options: { admin?: boolean } = {}
): Promise<ApiResponse<{ variants: ProductVariant[] }>> {
  try {
    // Visitors only receive active variants; an admin token (admin screens) also gets inactive ones.
    const response = await apiClient<{ variants: ProductVariant[] }>(
      `/products/${productId}/variants`,
      // Spec 047: the shopper's answer is cached (a product write clears it); the admin's never is.
      { requireAuth: Boolean(options.admin), ...(options.admin ? {} : cachedFetch([CACHE_TAGS.catalog])) }
    );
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
 * Create a new product variant
 */
export async function createVariant(
  variantData: {
    productId: string;
    name: string;
    sku: string;
    price: number;
    stockQuantity: number;
    attributes?: Record<string, any>;
    isActive?: boolean;
    isDefault?: boolean;
  }
): Promise<ApiResponse<ProductVariant>> {
  try {
    const response = await apiClient<ProductVariant>('/variants', {
      method: 'POST',
      body: JSON.stringify(variantData),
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

/**
 * Update an existing product variant
 */
export async function updateVariant(
  variantId: string,
  variantData: {
    name?: string;
    sku?: string;
    price?: number;
    stockQuantity?: number;
    attributes?: Record<string, any>;
    isActive?: boolean;
    isDefault?: boolean;
  }
): Promise<ApiResponse<ProductVariant>> {
  try {
    const response = await apiClient<ProductVariant>(`/variants/${variantId}`, {
      method: 'PUT',
      body: JSON.stringify(variantData),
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

/**
 * Delete a product variant
 */
export async function deleteVariant(
  variantId: string
): Promise<ApiResponse<void>> {
  try {
    const response = await apiClient<void>(`/variants/${variantId}`, {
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

/**
 * Set default variant for a product
 */
export async function setDefaultVariant(
  productId: string,
  variantId: string
): Promise<ApiResponse<ProductVariant>> {
  try {
    const response = await apiClient<ProductVariant>(
      `/products/${productId}/default-variant`,
      {
        method: 'PATCH',
        body: JSON.stringify({ variantId }),
        requireAuth: true,
      }
    );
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
 * Bulk create product variants (for Bulk Variant Wizard)
 */
export async function bulkCreateVariants(
  productId: string,
  variants: Array<{
    name: string;
    sku: string;
    price: number;
    stockQuantity: number;
    attributes?: Record<string, any>;
    isActive?: boolean;
    isDefault?: boolean;
  }>
): Promise<ApiResponse<{ variants: ProductVariant[]; count: number }>> {
  try {
    const response = await apiClient<{ variants: ProductVariant[]; count: number }>(
      '/variants/bulk-create',
      {
        method: 'POST',
        body: JSON.stringify({ productId, variants }),
        requireAuth: true,
      }
    );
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
 * Bulk update product variants
 */
export async function bulkUpdateVariants(
  updates: Array<{
    id: string;
    name?: string;
    sku?: string;
    price?: number;
    stockQuantity?: number;
    attributes?: Record<string, any>;
    isActive?: boolean;
    isDefault?: boolean;
  }>
): Promise<ApiResponse<{ count: number }>> {
  try {
    const response = await apiClient<{ count: number }>(
      '/variants/bulk-update',
      {
        method: 'PUT',
        body: JSON.stringify({ variants: updates }),
        requireAuth: true,
      }
    );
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
 * Bulk delete product variants
 */
export async function bulkDeleteVariants(
  variantIds: string[]
): Promise<ApiResponse<{ count: number }>> {
  try {
    const response = await apiClient<{ count: number }>(
      '/variants/bulk-delete',
      {
        method: 'DELETE',
        body: JSON.stringify({ variantIds }),
        requireAuth: true,
      }
    );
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
