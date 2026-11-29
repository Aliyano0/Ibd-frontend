"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type {
  ApiResponse,
  User,
  Address,
  CreateAddressData,
  ActiveDraftSummary,
  DraftResumeResult,
  WishlistProductItem,
} from "@/types/api";

/**
 * Get user profile
 */
export async function getUserProfile(): Promise<ApiResponse<User>> {
  try {
    const response = await apiClient<User>("/users/profile", {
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
 * Update user profile
 */
export async function updateUserProfile(
  data: Partial<Pick<User, "fullName" | "phoneNumber">>,
): Promise<ApiResponse<User>> {
  try {
    const response = await apiClient<User>("/users/profile", {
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
 * Change user password
 */
export async function updatePassword(
  currentPassword: string,
  newPassword: string,
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/users/password", {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ currentPassword, newPassword }),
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
 * Get user addresses
 */
export async function getUserAddresses(): Promise<ApiResponse<Address[]>> {
  try {
    const response = await apiClient<Address[]>("/users/addresses", {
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
 * Add a new address
 */
export async function addAddress(data: CreateAddressData): Promise<ApiResponse<Address>> {
  try {
    const response = await apiClient<Address>("/users/addresses", {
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
 * Update an address
 */
export async function updateAddress(
  addressId: string,
  data: Partial<CreateAddressData>,
): Promise<ApiResponse<Address>> {
  try {
    const response = await apiClient<Address>(`/users/addresses/${addressId}`, {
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
 * Delete an address
 */
export async function deleteAddress(addressId: string): Promise<ApiResponse<null>> {
  try {
    const response = await apiClient<null>(`/users/addresses/${addressId}`, {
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

// ============================================
// DRAFT RECOVERY (Spec 040 §3)
// ============================================

/**
 * Active draft summary for the account-area "Continue your checkout" card.
 *
 * `data` is `null` when there is no active draft — deliberately side-effect-free on
 * the backend, so merely opening the account area never invalidates the resume link
 * already sitting in a recovery email.
 */
export async function getMyDraft(): Promise<ApiResponse<ActiveDraftSummary | null>> {
  try {
    return await apiClient<ActiveDraftSummary | null>("/users/me/draft", {
      requireAuth: true,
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

/**
 * Mint a fresh resume token and hand it back so the caller can navigate to
 * `/checkout?resume=<token>`. Rotates the stored hash — the previous link dies.
 */
export async function resumeMyDraft(): Promise<ApiResponse<DraftResumeResult>> {
  try {
    return await apiClient<DraftResumeResult>("/users/me/draft/resume", {
      method: "POST",
      requireAuth: true,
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

/** Discard the active draft ("Discard" in the account area). */
export async function discardMyDraft(): Promise<ApiResponse<{ deleted: number }>> {
  try {
    return await apiClient<{ deleted: number }>("/users/me/draft", {
      method: "DELETE",
      requireAuth: true,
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

// ============================================
// WISHLIST (Spec 040 §4) — authenticated only
// ============================================

/** Server-backed wishlist (newest first, joined with product data). */
export async function getWishlist(): Promise<ApiResponse<{ items: WishlistProductItem[] }>> {
  try {
    return await apiClient<{ items: WishlistProductItem[] }>("/users/me/wishlist", {
      requireAuth: true,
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

/**
 * Add a product. Idempotent on the backend, so a double-tap on the wishlist toggle
 * is harmless.
 */
export async function addWishlistItem(
  productId: string,
): Promise<ApiResponse<WishlistProductItem>> {
  try {
    return await apiClient<WishlistProductItem>("/users/me/wishlist", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify({ productId }),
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

export async function removeWishlistItem(productId: string): Promise<ApiResponse<null>> {
  try {
    return await apiClient<null>(`/users/me/wishlist/${productId}`, {
      method: "DELETE",
      requireAuth: true,
    });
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

/**
 * One-time merge of a guest's locally-stored wishlist into the account on login.
 * Skips unknown/inactive products; safe to call repeatedly.
 */
export async function mergeWishlist(
  productIds: string[],
): Promise<ApiResponse<{ added: number; skipped: number }>> {
  try {
    return await apiClient<{ added: number; skipped: number }>("/users/me/wishlist/merge", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify({ productIds }),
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
