"use server";

import { apiClient } from "@/lib/api-client";
import { CACHE_TAGS, cachedFetch, invalidateAfterWrite } from "@/lib/cache";
import { handleApiError } from "@/lib/errors";
import type { ApiResponse } from "@/types/api";
import { backendFetch } from "@/lib/backend-fetch";

export interface VariantImage {
  id: string;
  variantId: string;
  url: string;
  altText?: string;
  displayOrder: number;
  createdAt: string;
}

export interface AddVariantImageData {
  variantId: string;
  url: string;
  altText?: string;
  displayOrder?: number;
}

export interface UpdateVariantImageData {
  url?: string;
  altText?: string;
  displayOrder?: number;
}

/**
 * Get all images for a variant
 */
export async function getVariantImages(
  variantId: string,
  options: { admin?: boolean } = {},
): Promise<ApiResponse<VariantImage[]>> {
  try {
    // Images of an inactive variant are admin-only; admin screens pass `{ admin: true }`.
    const response = await apiClient<VariantImage[]>(`/variants/${variantId}/images`, {
      requireAuth: Boolean(options.admin),
      ...(options.admin ? {} : cachedFetch([CACHE_TAGS.catalog])),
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
 * Upload variant images to Cloudinary
 * @param variantId - The variant ID
 * @param formData - FormData containing image files
 */
export async function uploadVariantImages(
  variantId: string,
  formData: FormData,
): Promise<ApiResponse<VariantImage[]>> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const token = await getAuthToken();

    const response = await backendFetch(`${apiUrl}/admin/variants/${variantId}/images`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData, // Send FormData directly for multipart upload
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: data.message || "Failed to upload images",
        error: data.error,
        data: undefined,
      };
    }

    // Raw fetch (multipart), so the apiClient hook does not see it: clear the product cache here.
    invalidateAfterWrite(`/admin/variants/${variantId}/images`, "POST");

    return {
      success: true,
      message: data.message || "Images uploaded successfully",
      data: data.data,
    };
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

// Helper to get auth token from cookies
async function getAuthToken(): Promise<string | null> {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  return cookieStore.get("accessToken")?.value || null;
}

/**
 * Add a new image to a variant (manual URL entry)
 */
export async function addVariantImage(
  data: AddVariantImageData,
): Promise<ApiResponse<VariantImage>> {
  try {
    const response = await apiClient<VariantImage>("/variant-images", {
      method: "POST",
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

/**
 * Update a variant image
 */
export async function updateVariantImage(
  imageId: string,
  data: UpdateVariantImageData,
): Promise<ApiResponse<VariantImage>> {
  try {
    const response = await apiClient<VariantImage>(`/variant-images/${imageId}`, {
      method: "PUT",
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

/**
 * Delete a variant image
 */
export async function deleteVariantImage(
  imageId: string,
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>(`/variant-images/${imageId}`, {
      method: "DELETE",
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
