"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type { ApiResponse, CartResponse, AddToCartData, UpdateCartItemData } from "@/types/api";
import type { KitChoices } from "@/types/kits";

/**
 * Get the current user's cart
 */
export async function getCart(): Promise<ApiResponse<CartResponse>> {
  try {
    const response = await apiClient<CartResponse>("/cart", {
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
    const response = await apiClient<CartResponse>("/cart/items", {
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
 * Update cart item quantity
 */
export async function updateCartItem(
  cartItemId: string,
  data: UpdateCartItemData,
): Promise<ApiResponse<CartResponse>> {
  try {
    const response = await apiClient<CartResponse>(`/cart/items/${cartItemId}`, {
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
 * Remove an item from the cart
 */
export async function removeFromCart(cartItemId: string): Promise<ApiResponse<CartResponse>> {
  try {
    const response = await apiClient<CartResponse>(`/cart/items/${cartItemId}`, {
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
 * Clear all items from the cart
 */
export async function clearCart(): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/cart", {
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
    };
  }
}

/**
 * Get cart item count
 */
export async function getCartCount(): Promise<ApiResponse<{ count: number }>> {
  try {
    const response = await apiClient<{ count: number }>("/cart/count", {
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

// ─── Kits (frontend spec 054 FE 5b, backend spec 057 BE 4b) ────────────────────────────

const cartFailure = (error: unknown): ApiResponse<CartResponse> => {
  const errorResponse = handleApiError(error);
  return {
    success: false,
    message: errorResponse.message,
    error: errorResponse.error,
    data: undefined,
  };
};

/**
 * Add kits to the account cart. The same kit with the same choices is one line (the quantity adds up, at most 10);
 * the kit must be orderable now. Answers the cart, so the line's id comes back with it.
 */
export async function addKitToCart(data: {
  kitId: string;
  quantity: number;
  choices?: KitChoices;
}): Promise<ApiResponse<CartResponse>> {
  try {
    return await apiClient<CartResponse>("/cart/kits", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify({
        kitId: data.kitId,
        quantity: data.quantity,
        ...(data.choices && Object.keys(data.choices).length > 0 ? { choices: data.choices } : {}),
      }),
    });
  } catch (error: unknown) {
    return cartFailure(error);
  }
}

/** Set how many of a kit line the account cart holds (1 to 10; stock is checked). */
export async function updateCartKit(
  cartKitId: string,
  quantity: number,
): Promise<ApiResponse<CartResponse>> {
  try {
    return await apiClient<CartResponse>(`/cart/kits/${encodeURIComponent(cartKitId)}`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ quantity }),
    });
  } catch (error: unknown) {
    return cartFailure(error);
  }
}

/** Take a kit line out of the account cart. Works even when the kit has gone off sale. */
export async function removeCartKit(cartKitId: string): Promise<ApiResponse<CartResponse>> {
  try {
    return await apiClient<CartResponse>(`/cart/kits/${encodeURIComponent(cartKitId)}`, {
      method: "DELETE",
      requireAuth: true,
    });
  } catch (error: unknown) {
    return cartFailure(error);
  }
}
