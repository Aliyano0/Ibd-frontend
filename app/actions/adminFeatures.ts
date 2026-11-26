"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type { AdminFeature, ApiResponse } from "@/types/api";

/** Admin → Features: every optional feature with its on/off state (GET /admin/features) */
export async function getAdminFeatures(): Promise<ApiResponse<{ features: AdminFeature[] }>> {
  try {
    return await apiClient<{ features: AdminFeature[] }>("/admin/features", { requireAuth: true });
  } catch (error: unknown) {
    const e = handleApiError(error);
    return { success: false, message: e.message, error: e.error, data: undefined };
  }
}

/** Switch a feature on/off and/or change its number, e.g. the gift-wrap fee (PATCH /admin/features/:id) */
export async function updateAdminFeature(
  id: string,
  change: { enabled?: boolean; settingValue?: number },
): Promise<ApiResponse<{ feature: AdminFeature }>> {
  try {
    return await apiClient<{ feature: AdminFeature }>(`/admin/features/${encodeURIComponent(id)}`, {
      method: "PATCH",
      requireAuth: true,
      body: JSON.stringify(change),
    });
  } catch (error: unknown) {
    const e = handleApiError(error);
    return { success: false, message: e.message, error: e.error, data: undefined };
  }
}
