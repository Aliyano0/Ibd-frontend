import type { Address } from "@/types/api";
import { resolveRegion } from "@/lib/deliveryRegions";

/**
 * Saved addresses whose "Sindh" was never really chosen (spec 060 §3.2). Checkout used to preselect Sindh, so a saved
 * Lahore address can say Sindh and would be charged its price. Such an address is asked about once: another province
 * corrects the saved address, and "Sindh" is remembered here, in this browser, so it is not asked again.
 */
const STORAGE_KEY = "ibd-confirmed-sindh-addresses";
const entryFor = (address: Pick<Address, "id" | "city">) => `${address.id}:${address.city}`;

const read = (): string[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
};

export const needsProvinceCheck = (address: Pick<Address, "id" | "city" | "state">): boolean =>
  resolveRegion(address.state, address.city) === "SINDH" && !read().includes(entryFor(address));

export const rememberSindh = (address: Pick<Address, "id" | "city">): void => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([...new Set([...read(), entryFor(address)])].slice(-50)),
    );
  } catch {
    // Storage is full or blocked: the shopper is asked again next time
  }
};
