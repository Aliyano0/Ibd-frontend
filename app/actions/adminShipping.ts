"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type { ApiResponse, ShippingMethod } from "@/types/api";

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
}

// ─── Get All Shipping Methods (Admin) ──────────────────────────

export async function getAllShippingMethodsAdmin(): Promise<
  ApiResponse<{ shippingMethods: ShippingMethod[] }>
> {
  try {
    const response = await apiClient<{ shippingMethods: ShippingMethod[] }>(
      "/shipping-methods/admin/all",
      {
        requireAuth: true,
      },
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

// ─── Delete Shipping Method ────────────────────────────────────

export async function deleteShippingMethod(id: string): Promise<ApiResponse<void>> {
  try {
    const response = await apiClient<void>(`/shipping-methods/admin/${id}`, {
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
