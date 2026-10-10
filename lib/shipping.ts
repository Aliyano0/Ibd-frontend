import type { ShippingMethod } from "@/types/api";

/**
 * The order total above which delivery is free (spec 043 D10) — read from the shipping method,
 * never hard-coded, because the owner changes it.
 *
 * Uses the active `standard` method; if there is none, the lowest threshold among active methods.
 * Returns `null` when no method offers free delivery, so callers simply leave the claim out.
 */
export function getFreeDeliveryThreshold(methods: ShippingMethod[] | undefined | null): number | null {
  const active = (methods ?? []).filter((m) => m.isActive !== false);
  const standard = active.find((m) => m.code === "standard");
  const pick = (m?: ShippingMethod) => (m?.freeShippingThreshold != null ? Number(m.freeShippingThreshold) : null);

  const fromStandard = pick(standard);
  if (fromStandard !== null && fromStandard > 0) return fromStandard;

  const all = active.map(pick).filter((t): t is number => t !== null && t > 0);
  return all.length ? Math.min(...all) : null;
}

/** "Rs. 1,200" */
export function formatRs(amount: number): string {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}
