"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { CACHE_TAGS, CATALOG_SECONDS, cachedFetch } from "@/lib/cache";
import type { ApiResponse } from "@/types/api";
import type { PublicKit } from "@/types/kits";

/**
 * Public kit read (frontend spec 054 FE 5b, backend spec 057 §6).
 *
 * One cached call answers everything the shop needs about kits: the navbar link (is any kit live?), the `/kits`
 * list and every kit page (found by its address in this list, so an unknown address costs no backend call).
 * Cached with the catalogue tag: a kit write clears it at once, an order moving stock clears it in the background,
 * and the signed call the backend makes when a kit starts or ends clears it on time. The lifetime is the
 * catalogue's day, not the campaign pages' hour, because the root layout reads this list on every page and a
 * cached page refreshes as often as its shortest-lived fetch (spec 047): an hour here would make every product page
 * rebuild hourly. The day is only a safety net; a kit whose end has passed is also hidden by the browser clock.
 * The API answers with an empty list while the Kits switch is off.
 */
export async function getKits(): Promise<ApiResponse<{ kits: PublicKit[] }>> {
  try {
    return await apiClient<{ kits: PublicKit[] }>(
      "/kits",
      cachedFetch([CACHE_TAGS.catalog], CATALOG_SECONDS),
    );
  } catch (error) {
    const { message, error: details } = handleApiError(error);
    return { success: false, message, error: details, data: undefined };
  }
}
