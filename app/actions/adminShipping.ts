"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type {
  ApiResponse,
  ShippingMethod,
  ShippingMethodsResponse,
  ShippingRate,
} from "@/types/api";

// ─── Shipping Method Types ─────────────────────────────────────

export interface CreateShippingMethodData {
  name: string;
  code: string;
  description?: string;
  duration: string;
  baseCost: number;
  freeShippingThreshold?: number | null;
  conditionalCost?: number | null;
  isActive?: boolean;
  displayOrder?: number;
  /** Offered for Karachi addresses only (spec 060) */
  karachiOnly?: boolean;
  /** False for a method meant only for other regions */
  offeredInKarachi?: boolean;
}

export interface UpdateShippingMethodData {
  name?: string;
  code?: string;
  description?: string;
  duration?: string;
  baseCost?: number;
  freeShippingThreshold?: number | null;
  conditionalCost?: number | null;
  isActive?: boolean;
  displayOrder?: number;
  /** Offered for Karachi addresses only (spec 060) */
  karachiOnly?: boolean;
  /** False for a method meant only for other regions */
  offeredInKarachi?: boolean;
}

export interface AdminShippingMethodsResponse extends ShippingMethodsResponse {
  /** Regions no active method delivers to; prices by region can only be on when this is empty (spec 060) */
  missingRegions?: string[];
}

// ─── Get All Shipping Methods (Admin) ──────────────────────────

export async function getAllShippingMethodsAdmin(): Promise<
  ApiResponse<AdminShippingMethodsResponse>
> {
  try {
    const response = await apiClient<AdminShippingMethodsResponse>("/shipping-methods/admin/all", {
      requireAuth: true,
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

// ─── Create Shipping Method ────────────────────────────────────

export async function createShippingMethod(
  data: CreateShippingMethodData,
): Promise<ApiResponse<ShippingMethod>> {
  try {
    const response = await apiClient<ShippingMethod>("/shipping-methods/admin", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

// ─── Update Shipping Method ────────────────────────────────────

export async function updateShippingMethod(
  id: string,
  data: UpdateShippingMethodData,
): Promise<ApiResponse<ShippingMethod>> {
  try {
    const response = await apiClient<ShippingMethod>(`/shipping-methods/admin/${id}`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

// ─── Charges by region (spec 060) ──────────────────────────────

/** Replaces a method's charges for the regions outside Karachi */
export async function updateShippingRates(
  id: string,
  rates: ShippingRate[],
): Promise<ApiResponse<ShippingMethod>> {
  try {
    return await apiClient<ShippingMethod>(
      `/shipping-methods/admin/${encodeURIComponent(id)}/rates`,
      { method: "PUT", requireAuth: true, body: JSON.stringify({ rates }) },
    );
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

// ─── Delete Shipping Method ────────────────────────────────────

export async function deleteShippingMethod(id: string): Promise<ApiResponse<void>> {
  try {
    const response = await apiClient<void>(`/shipping-methods/admin/${id}`, {
      method: "DELETE",
      requireAuth: true,
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}
