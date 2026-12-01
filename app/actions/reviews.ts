"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { CACHE_TAGS, cachedFetch } from "@/lib/cache";
import { getCSRFTokenPair } from "@/app/actions/csrf";
import type {
  ApiResponse,
  Review,
  CreateReviewData,
  UpdateReviewData,
  ReviewFilters,
  PaginationMeta,
  ProductReviewsResponse,
  ReviewInviteLookup,
  SubmitInviteReviewData,
} from "@/types/api";

/**
 * Create a new review for a product
 */
export async function createReview(data: CreateReviewData): Promise<ApiResponse<Review>> {
  try {
    const response = await apiClient<Review>("/reviews", {
      method: "POST",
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

/**
 * Get reviews for a specific product
 */
export async function getProductReviews(
  productId: string,
  filters: ReviewFilters = {},
): Promise<ApiResponse<ProductReviewsResponse>> {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/products/${productId}/reviews${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    // Spec 053 §2 — product reviews are catalogue data: a moderation write clears the tag.
    const response = await apiClient<ProductReviewsResponse>(
      endpoint,
      cachedFetch([CACHE_TAGS.catalog]),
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
 * Add a review for a specific product
 */
export async function addProductReview(
  productId: string,
  rating: number,
  comment: string,
): Promise<ApiResponse<Review>> {
  try {
    const response = await apiClient<Review>(`/products/${productId}/reviews`, {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify({ rating, comment }),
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
 * Get current user's reviews
 */
export async function getMyReviews(
  filters: ReviewFilters = {},
): Promise<ApiResponse<{ reviews: Review[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/reviews/my-reviews${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    const response = await apiClient<{ reviews: Review[]; pagination: PaginationMeta }>(endpoint, {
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
 * Get a specific review by ID
 */
export async function getReviewById(reviewId: string): Promise<ApiResponse<Review>> {
  try {
    const response = await apiClient<Review>(`/reviews/${reviewId}`, {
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
 * Update a review
 */
export async function updateReview(
  reviewId: string,
  data: UpdateReviewData,
): Promise<ApiResponse<Review>> {
  try {
    const response = await apiClient<Review>(`/reviews/${reviewId}`, {
      method: "PUT",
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

/**
 * Delete a review
 */
/**
 * Spec 053 §3 / backend 056 §6 — signed-out invite lookup. Never cached: the link can expire
 * or be closed when every product has been reviewed.
 */
export async function lookupReviewInvite(token: string): Promise<ApiResponse<ReviewInviteLookup>> {
  try {
    const csrf = await getCSRFTokenPair();
    const headers: Record<string, string> = {};
    if (csrf) {
      headers["X-XSRF-TOKEN"] = csrf.token;
      headers["X-XSRF-SIGNATURE"] = csrf.signature;
    }
    return await apiClient<ReviewInviteLookup>("/review-invites/lookup", {
      method: "POST",
      requireAuth: false,
      body: JSON.stringify({ token }),
      headers,
      cache: "no-store",
    });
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

/** Spec 053 §3 — submit one invited review with the same guest CSRF pair. */
export async function submitInviteReview(
  data: SubmitInviteReviewData,
): Promise<ApiResponse<Review>> {
  try {
    const csrf = await getCSRFTokenPair();
    const headers: Record<string, string> = {};
    if (csrf) {
      headers["X-XSRF-TOKEN"] = csrf.token;
      headers["X-XSRF-SIGNATURE"] = csrf.signature;
    }
    return await apiClient<Review>("/review-invites/reviews", {
      method: "POST",
      requireAuth: false,
      body: JSON.stringify(data),
      headers,
      cache: "no-store",
    });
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

export async function deleteReview(reviewId: string): Promise<ApiResponse<null>> {
  try {
    const response = await apiClient<null>(`/reviews/${reviewId}`, {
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
      data: null,
    };
  }
}
