import { getCatalogue } from "@/app/actions/catalogue";
import { brandOptionFilters } from "@/lib/brands";
import {
  DEFAULT_FILTERS,
  catalogueKey,
  catalogueParams,
  type InitialCatalogue,
} from "@/lib/catalogue";
import type { ListAddress } from "@/lib/listAddress";

/** The list an address asks for, loaded on the server. `undefined` when it could not be, so the browser tries */
export async function loadCatalogue(address: ListAddress): Promise<InitialCatalogue | undefined> {
  const { search, categories, brands, page, collection } = address;
  const params = catalogueParams(
    { ...DEFAULT_FILTERS, search, categories, brands },
    page,
    collection,
  );
  const answer = await getCatalogue(params, brandOptionFilters(params)).catch(() => null);
  return answer?.products.success ? { key: catalogueKey(params), ...answer } : undefined;
}

/** Whether the address names a page after the last one. The browser opens the last page there */
export async function pastTheEnd(address: ListAddress): Promise<boolean> {
  if (address.page <= 1) return false;
  const pages = (await loadCatalogue(address))?.products.data?.pagination.totalPages;
  return pages !== undefined && address.page > pages;
}
