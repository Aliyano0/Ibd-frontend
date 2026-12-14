import type { ShippingMethod } from "@/types/api";
import { formatPrice } from "@/lib/currency";

/**
 * The order total above which delivery is free (spec 043 D10) — read from the shipping method,
 * never hard-coded, because the owner changes it.
 *
 * Uses the active `standard` method; if there is none, the lowest threshold among active methods.
 * Returns `null` when no method offers free delivery, so callers simply leave the claim out.
 */
export function getFreeDeliveryThreshold(
  methods: ShippingMethod[] | undefined | null,
): number | null {
  // While delivery is priced by region (spec 060) a method's own amount is Karachi's, so callers then say "in Karachi"
  const active = (methods ?? []).filter(
    (m) => m.isActive !== false && m.offeredInKarachi !== false,
  );
  const standard = active.find((m) => m.code === "standard");
  const pick = (m?: ShippingMethod) =>
    m?.freeShippingThreshold != null ? Number(m.freeShippingThreshold) : null;

  const fromStandard = pick(standard);
  if (fromStandard !== null && fromStandard > 0) return fromStandard;

  const all = active.map(pick).filter((t): t is number => t !== null && t > 0);
  return all.length ? Math.min(...all) : null;
}

/** What standard delivery would charge for an order, and how long it takes. */
export interface StandardDelivery {
  /** Rupees; 0 when this subtotal qualifies for free delivery. */
  cost: number;
  /** Business days from the method's own wording, or null when it cannot be read as numbers. */
  days: { min: number; max: number } | null;
}

/** "2-4 business days" -> 2..4; "3 business days" -> 3..3; anything else -> null (never guessed). */
function parseDeliveryDays(duration: string | undefined): StandardDelivery["days"] {
  const match = /^\s*(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(?:business\s+|working\s+)?days?\b/i.exec(
    duration ?? "",
  );
  if (!match) return null;
  const min = Number(match[1]);
  const max = Number(match[2] ?? match[1]);
  return max >= min ? { min, max } : null;
}

/**
 * Standard delivery **in Karachi** for a given subtotal, following the backend's rule (order.service.ts, which decides what is
 * charged): at or above `freeShippingThreshold` it is free; below it, `conditionalCost`, else `baseCost`; with no
 * threshold, `baseCost`. Returns null when there is no active standard method or the numbers are unusable, so callers
 * say nothing about delivery rather than something wrong.
 */
export function getStandardDelivery(
  subtotal: number,
  methods: ShippingMethod[] | undefined | null,
): StandardDelivery | null {
  const method = (methods ?? []).find(
    (m) => m.code === "standard" && m.isActive !== false && m.offeredInKarachi !== false,
  );
  if (!method || !Number.isFinite(subtotal)) return null;

  const threshold =
    method.freeShippingThreshold != null ? Number(method.freeShippingThreshold) : null;
  const belowThreshold = Number(method.conditionalCost ?? method.baseCost);
  const cost =
    threshold === null ? Number(method.baseCost) : subtotal >= threshold ? 0 : belowThreshold;
  if (!Number.isFinite(cost)) return null;

  return { cost, days: parseDeliveryDays(method.duration) };
}

/**
 * The delivery cost a shipping method charges for a goods subtotal — the rule the backend applies
 * (spec 054, manual orders) and the storefront uses: at/above the free threshold it is free; below it,
 * the conditional cost (falling back to base); with no threshold, base cost. Returns 0 when there is no
 * method. This is the single cost function used by both `lib/shipping.ts` (checkout) and `lib/manualOrder.ts`
 * (the manual-order form), so the two screens can never drift apart.
 */
export function deliveryCostFor(
  method: ShippingMethod | null | undefined,
  goodsSubtotal: number,
): number {
  if (!method) return 0;
  const base = Number.isFinite(method.baseCost) ? method.baseCost : 0;
  const threshold =
    method.freeShippingThreshold != null && Number.isFinite(method.freeShippingThreshold)
      ? Number(method.freeShippingThreshold)
      : null;
  if (threshold === null) return base;
  if (goodsSubtotal >= threshold) return 0;
  const conditional =
    method.conditionalCost != null && Number.isFinite(method.conditionalCost)
      ? Number(method.conditionalCost)
      : null;
  return conditional ?? base;
}

/**
 * How close a goods subtotal is to a method's free-delivery threshold, for the progress bar. Null when the method has
 * no threshold (or there is no method). Uses the same threshold rule as {@link deliveryCostFor}.
 */
export function freeShippingProgressFor(
  method: ShippingMethod | null | undefined,
  goodsSubtotal: number,
): { threshold: number; remaining: number; isEligible: boolean; percentage: number } | null {
  if (!method?.freeShippingThreshold) return null;
  const threshold = Number(method.freeShippingThreshold);
  if (!Number.isFinite(threshold) || threshold <= 0) return null;
  return {
    threshold,
    remaining: Math.max(threshold - goodsSubtotal, 0),
    isEligible: goodsSubtotal >= threshold,
    percentage: Math.min((goodsSubtotal / threshold) * 100, 100),
  };
}

/**
 * The one way a price is written on the storefront: "Rs. 1,200" (whole rupees; paisa only when present, "Rs. 99.50").
 * The formatting itself lives in `lib/currency.ts` (fixed locale, thousands grouping); this name stays because every
 * storefront screen already imports it. Accepts the strings the API returns ("950.00").
 */
export function formatRs(amount: number | string | null | undefined): string {
  return formatPrice(amount);
}
