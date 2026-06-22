'use server';

import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  Review,
  CreateReviewData,
  UpdateReviewData,
  ReviewFilters,
  PaginationMeta,
} from '@/types/api';

/**
 * Create a new review for a product
 */
export async function createReview(data: CreateReviewData): Promise<ApiResponse<Review>> {
  try {
    const response = await apiClient<Review>('/reviews', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to create review',
      data: undefined,
    };
  }
}

/**
 * Get reviews for a specific product
 */
export async function getProductReviews(
  productId: string,
  filters: ReviewFilters = {}
): Promise<ApiResponse<{ reviews: Review[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/products/${productId}/reviews${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await apiClient<{ reviews: Review[]; pagination: PaginationMeta }>(endpoint);

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to fetch reviews',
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
  comment: string
): Promise<ApiResponse<Review>> {
  try {
    const response = await apiClient<Review>(`/products/${productId}/reviews`, {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ rating, comment }),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to add review',
      data: undefined,
    };
  }
}

/**
 * Get current user's reviews
 */
export async function getMyReviews(
  filters: ReviewFilters = {}
): Promise<ApiResponse<{ reviews: Review[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/reviews/my-reviews${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await apiClient<{ reviews: Review[]; pagination: PaginationMeta }>(endpoint, {
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to fetch your reviews',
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
    return {
      success: false,
      message: error.message || 'Failed to fetch review',
      data: undefined,
    };
  }
}

/**
 * Update a review
 */
export async function updateReview(
  reviewId: string,
  data: UpdateReviewData
): Promise<ApiResponse<Review>> {
  try {
    const response = await apiClient<Review>(`/reviews/${reviewId}`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to update review',
      data: undefined,
    };
  }
}

/**
 * Delete a review
 */
export async function deleteReview(reviewId: string): Promise<ApiResponse<null>> {
  try {
    const response = await apiClient<null>(`/reviews/${reviewId}`, {
      method: 'DELETE',
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to delete review',
      data: null,
    };
  }
}
