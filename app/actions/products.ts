'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type {
  ApiResponse,
  Product,
  Category,
  ProductFilters,
  PaginationMeta,
} from '@/types/api';

/**
 * Get all products with optional filters
 */
export async function getProducts(
  filters: ProductFilters = {}
): Promise<ApiResponse<{ products: Product[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/products${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    // `includeInactive` (soft-deleted products) is admin-only on the backend, which reads the token
    // to decide. Send it for that request only; the public storefront stays anonymous and cacheable.
    const response = await apiClient<{ products: Product[]; pagination: PaginationMeta }>(endpoint, {
      requireAuth: Boolean(filters.includeInactive),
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
 * Get a single product by ID.
 *
 * A hidden (soft-deleted) product is "not found" for everyone except an admin. Admin screens pass
 * `{ admin: true }` so the request carries the session token; the storefront stays anonymous.
 */
export async function getProductById(
  id: string,
  options: { admin?: boolean } = {}
): Promise<ApiResponse<Product>> {
  try {
    const response = await apiClient<Product>(`/products/${id}`, { requireAuth: Boolean(options.admin) });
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
 * Get a single product by slug
 */
export async function getProductBySlug(slug: string): Promise<ApiResponse<Product>> {
  try {
    const response = await apiClient<Product>(`/products/slug/${slug}`);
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
 * Search products
 */
export async function searchProducts(
  query: string,
  page = 1,
  limit = 20
): Promise<ApiResponse<{ products: Product[]; pagination: PaginationMeta }>> {
  return getProducts({ search: query, page, limit });
}

/**
 * Get featured products
 */
export async function getFeaturedProducts(
  limit = 8,
  revalidate?: number
): Promise<ApiResponse<Product[]>> {
  try {
    const response = await apiClient<Product[]>(`/products/featured?limit=${limit}`, revalidate ? { next: { revalidate } } : undefined);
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
 * Get new arrival products
 */
export async function getNewArrivals(
  limit = 8,
  revalidate?: number
): Promise<ApiResponse<Product[]>> {
  try {
    const response = await apiClient<Product[]>(`/products/new-arrivals?limit=${limit}`, revalidate ? { next: { revalidate } } : undefined);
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
 * Get Locally Manufactured products
 */
export async function getLocallyManufactured(
  limit = 8,
  revalidate?: number
): Promise<ApiResponse<Product[]>> {
  try {
    const response = await apiClient<Product[]>(`/products/locally-manufactured?limit=${limit}`, revalidate ? { next: { revalidate } } : undefined);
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
 * Get all categories
 */
export async function getCategories(
  page = 1,
  limit = 50
): Promise<ApiResponse<{ categories: Category[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    const response = await apiClient<{ categories: Category[]; pagination: PaginationMeta }>(
      `/categories?${queryParams.toString()}`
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
 * Get category tree view (hierarchical structure)
 */
export async function getCategoryTreeView(revalidate?: number): Promise<ApiResponse<{ categories: Category[] }>> {
  try {
    const response = await apiClient<{ categories: Category[] }>('/categories/tree-view', revalidate ? { next: { revalidate } } : undefined);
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
 * Get a single category by ID
 */
export async function getCategoryById(id: string): Promise<ApiResponse<Category>> {
  try {
    const response = await apiClient<Category>(`/categories/${id}`);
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
 * Get a single category by slug
 */
export async function getCategoryBySlug(slug: string): Promise<ApiResponse<Category>> {
  try {
    const response = await apiClient<Category>(`/categories/slug/${slug}`);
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
 * Get products by category ID
 */
export async function getProductsByCategory(
  categoryId: string,
  filters: Omit<ProductFilters, 'categoryId'> = {}
): Promise<ApiResponse<{ products: Product[]; pagination: PaginationMeta }>> {
  return getProducts({ ...filters, categoryId });
}

/**
 * Get products by category slug
 */
export async function getProductsByCategorySlug(
  categorySlug: string,
  page = 1,
  limit = 20
): Promise<ApiResponse<{ products: Product[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    const response = await apiClient<{ products: Product[]; pagination: PaginationMeta }>(
      `/categories/slug/${categorySlug}/products?${queryParams.toString()}`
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
 * Check product stock availability
 * Returns current stock level and availability status
 */
export async function checkStock(productId: string): Promise<ApiResponse<{
  available: number;
  inStock: boolean;
}>> {
  try {
    const response = await apiClient<{ available: number; inStock: boolean }>(
      `/products/${productId}/stock`,
      {
        requireAuth: false,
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
