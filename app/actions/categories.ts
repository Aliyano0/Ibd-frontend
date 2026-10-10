"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type { ApiResponse } from "@/types/api";

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string | null;
  displayOrder: number;
  imageUrl?: string | null;
  isActive: boolean;
  children?: Category[];
  _count?: {
    products: number;
  };
}

/**
 * Get category tree view with hierarchy and product counts
 */
export async function getCategoryTreeView(): Promise<
  ApiResponse<{ categories: Category[] }>
> {
  try {
    const response = await apiClient<{ categories: Category[] }>(
      "/categories/tree-view"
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
 * Update a category (for inline editing)
 */
export async function updateCategory(
  categoryId: string,
  updates: {
    name?: string;
    slug?: string;
    description?: string;
    parentId?: string | null;
    displayOrder?: number;
    isActive?: boolean;
    /** Cloudinary URL for the homepage tile; `null` removes the photo. */
    imageUrl?: string | null;
  }
): Promise<ApiResponse<Category>> {
  try {
    const response = await apiClient<Category>(`/categories/${categoryId}`, {
      method: "PUT",
      body: JSON.stringify(updates),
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
 * Reorder categories (for drag-and-drop)
 */
export async function reorderCategories(
  updates: Array<{ id: string; displayOrder: number }>
): Promise<ApiResponse<{ count: number }>> {
  try {
    const response = await apiClient<{ count: number }>("/categories/reorder", {
      method: "PUT",
      body: JSON.stringify({ categories: updates }),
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
 * Create a single category
 */
export async function createCategory(categoryData: {
  name: string;
  slug?: string;
  description?: string;
  parentId?: string | null;
  displayOrder?: number;
  isActive?: boolean;
  imageUrl?: string | null;
}): Promise<ApiResponse<Category>> {
  try {
    const response = await apiClient<Category>("/categories", {
      method: "POST",
      body: JSON.stringify(categoryData),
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
 * Delete a category
 */
export async function deleteCategory(
  categoryId: string
): Promise<ApiResponse<void>> {
  try {
    const response = await apiClient<void>(`/categories/${categoryId}`, {
      method: "DELETE",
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
 * Bulk create categories
 */
export async function bulkCreateCategories(
  categories: Array<{
    name: string;
    slug?: string;
    description?: string;
    parentId?: string | null;
    displayOrder?: number;
    isActive?: boolean;
  }>
): Promise<ApiResponse<{ categories: Category[]; count: number }>> {
  try {
    const response = await apiClient<{
      categories: Category[];
      count: number;
    }>("/categories/bulk-create", {
      method: "POST",
      body: JSON.stringify({ categories }),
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
 * Bulk delete categories
 */
export async function bulkDeleteCategories(
  categoryIds: string[]
): Promise<ApiResponse<{ count: number }>> {
  try {
    const response = await apiClient<{ count: number }>(
      "/categories/bulk-delete",
      {
        method: "DELETE",
        body: JSON.stringify({ categoryIds }),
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

