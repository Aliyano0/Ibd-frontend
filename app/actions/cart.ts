'use server';

import { apiClient } from '@/lib/api-client';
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
    return {
      success: false,
      message: error.message || 'Failed to fetch cart',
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
    return {
      success: false,
      message: error.message || 'Failed to add item to cart',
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
    return {
      success: false,
      message: error.message || 'Failed to update cart item',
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
    return {
      success: false,
      message: error.message || 'Failed to remove item from cart',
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
    return {
      success: false,
      message: error.message || 'Failed to clear cart',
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
    return {
      success: false,
      message: error.message || 'Failed to get cart count',
      data: { count: 0 },
    };
  }
}
