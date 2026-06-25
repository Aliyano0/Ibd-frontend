'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type {
  ApiResponse,
  CartResponse,
  AddToCartData,
  UpdateCartItemData,
} from '@/types/api';

/**
 * Get the current user's cart
 */
export async function getCart(): Promise<ApiResponse<CartResponse>> {
  try {
    const response = await apiClient<CartResponse>('/cart', {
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
 * Add an item to the cart
 */
export async function addToCart(data: AddToCartData): Promise<ApiResponse<CartResponse>> {
  try {
    const response = await apiClient<CartResponse>('/cart/items', {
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

/**
 * Update cart item quantity
 */
export async function updateCartItem(
  cartItemId: string,
  data: UpdateCartItemData
): Promise<ApiResponse<CartResponse>> {
  try {
    const response = await apiClient<CartResponse>(`/cart/items/${cartItemId}`, {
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

/**
 * Remove an item from the cart
 */
export async function removeFromCart(cartItemId: string): Promise<ApiResponse<CartResponse>> {
  try {
    const response = await apiClient<CartResponse>(`/cart/items/${cartItemId}`, {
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
 * Clear all items from the cart
 */
export async function clearCart(): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/cart', {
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
    };
  }
}

/**
 * Get cart item count
 */
export async function getCartCount(): Promise<ApiResponse<{ count: number }>> {
  try {
    const response = await apiClient<{ count: number }>('/cart/count', {
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: { count: 0 },
    };
  }
}
