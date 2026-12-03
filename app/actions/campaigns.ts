"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { CACHE_TAGS, PAGE_SECONDS, cachedFetch } from "@/lib/cache";
import type { ApiResponse, PaginationMeta, Product } from "@/types/api";
import type { CampaignSlugEntry, PublicCampaign } from "@/types/deals";

/**
 * Public campaign reads (frontend spec 054 FE 3, backend spec 057 §8).
 *
 * Cached with the catalogue tag: a campaign or sale write clears it at once, and the signed call the backend makes
 * when a sale or campaign starts or ends clears it on time. The hour is only a safety net for a missed call, which
 * is why it is shorter than the catalogue's day: a page opening or closing must not wait a whole day.
 */

const failed = <T>(error: unknown): ApiResponse<T> => {
  const { message, error: details } = handleApiError(error);
  return { success: false, message, error: details, data: undefined };
};

/** Every address a campaign page may answer on. One small cached call; unknown addresses are refused from it. */
export async function getCampaignSlugs(): Promise<ApiResponse<{ campaigns: CampaignSlugEntry[] }>> {
  try {
    return await apiClient<{ campaigns: CampaignSlugEntry[] }>(
      "/campaigns/slugs",
      cachedFetch([CACHE_TAGS.catalog], PAGE_SECONDS),
    );
  } catch (error) {
    return failed(error);
  }
}

export async function getCampaign(
  slug: string,
): Promise<ApiResponse<{ campaign: PublicCampaign }>> {
  try {
    return await apiClient<{ campaign: PublicCampaign }>(
      `/campaigns/slug/${encodeURIComponent(slug)}`,
      cachedFetch([CACHE_TAGS.catalog], PAGE_SECONDS),
    );
  } catch (error) {
    return failed(error);
  }
}

export interface CampaignProductsOptions {
  page?: number;
  limit?: number;
  sortBy?: "price_asc" | "price_desc" | "newest";
}

/** A live campaign's sale products, priced by the API like every other list. */
export async function getCampaignProducts(
  slug: string,
  options: CampaignProductsOptions = {},
): Promise<ApiResponse<{ products: Product[]; pagination: PaginationMeta }>> {
  try {
    const query = new URLSearchParams();
    if (options.page) query.set("page", String(options.page));
    if (options.limit) query.set("limit", String(options.limit));
    if (options.sortBy) query.set("sortBy", options.sortBy);
    const suffix = query.size ? `?${query.toString()}` : "";
    return await apiClient<{ products: Product[]; pagination: PaginationMeta }>(
      `/campaigns/slug/${encodeURIComponent(slug)}/products${suffix}`,
      cachedFetch([CACHE_TAGS.catalog], PAGE_SECONDS),
    );
  } catch (error) {
    return failed(error);
  }
}

/** Live campaigns, soonest end first. The homepage picks its banner from these. */
export async function getLiveCampaigns(): Promise<ApiResponse<{ campaigns: PublicCampaign[] }>> {
  try {
    return await apiClient<{ campaigns: PublicCampaign[] }>(
      "/campaigns",
      cachedFetch([CACHE_TAGS.catalog], PAGE_SECONDS),
    );
  } catch (error) {
    return failed(error);
  }
}
