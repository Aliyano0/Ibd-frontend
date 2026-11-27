"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { CACHE_TAGS, cachedFetch } from "@/lib/cache";
import type { ApiResponse, Brand, BrandOption, BrandType } from "@/types/api";

/** The filters the brand counts follow: the same names the product list takes */
export interface BrandOptionFilters {
  categoryId?: string;
  categoryIds?: string;
  search?: string;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  locallyManufactured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  /** The ticked brands, comma-separated, so they stay listed even with no results */
  brand?: string;
}

const failed = (error: unknown) => {
  const { message, error: details } = handleApiError(error);
  return { success: false as const, message, error: details, data: undefined };
};

/** Filter options for shoppers. Cached with the catalogue; any catalogue write clears it */
export async function getBrandOptions(
  filters: BrandOptionFilters = {},
): Promise<ApiResponse<{ brands: BrandOption[] }>> {
  try {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== "") query.append(key, String(value));
    }
    const suffix = query.size ? `?${query.toString()}` : "";
    return await apiClient<{ brands: BrandOption[] }>(
      `/brands${suffix}`,
      cachedFetch([CACHE_TAGS.catalog]),
    );
  } catch (error) {
    return failed(error);
  }
}

/** Every brand, hidden ones included. Admin only, never cached */
export async function getAdminBrands(): Promise<ApiResponse<{ brands: Brand[] }>> {
  try {
    return await apiClient<{ brands: Brand[] }>("/admin/brands", { requireAuth: true });
  } catch (error) {
    return failed(error);
  }
}

export async function createBrand(input: {
  name: string;
  type: BrandType;
}): Promise<ApiResponse<Brand>> {
  try {
    return await apiClient<Brand>("/admin/brands", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify(input),
    });
  } catch (error) {
    return failed(error);
  }
}

/** Rename, change type, or restore (`isActive: true`) */
export async function updateBrand(
  id: string,
  changes: { name?: string; type?: BrandType; isActive?: boolean },
): Promise<ApiResponse<Brand>> {
  try {
    return await apiClient<Brand>(`/admin/brands/${encodeURIComponent(id)}`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify(changes),
    });
  } catch (error) {
    return failed(error);
  }
}

/** Hides the brand. Products keep their link to it, so restoring it brings them back */
export async function removeBrand(id: string): Promise<ApiResponse<Brand>> {
  try {
    return await apiClient<Brand>(`/admin/brands/${encodeURIComponent(id)}`, {
      method: "DELETE",
      requireAuth: true,
    });
  } catch (error) {
    return failed(error);
  }
}

export async function reorderBrands(
  order: Array<{ id: string; displayOrder: number }>,
): Promise<ApiResponse<unknown>> {
  try {
    return await apiClient("/admin/brands/reorder", {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ order }),
    });
  } catch (error) {
    return failed(error);
  }
}
