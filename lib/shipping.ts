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
  const active = (methods ?? []).filter((m) => m.isActive !== false);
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
 * Standard delivery for a given subtotal, following the backend's rule (order.service.ts, which decides what is
 * charged): at or above `freeShippingThreshold` it is free; below it, `conditionalCost`, else `baseCost`; with no
 * threshold, `baseCost`. Returns null when there is no active standard method or the numbers are unusable, so callers
 * say nothing about delivery rather than something wrong.
 */
export function getStandardDelivery(
  subtotal: number,
  methods: ShippingMethod[] | undefined | null,
): StandardDelivery | null {
  const method = (methods ?? []).find((m) => m.code === "standard" && m.isActive !== false);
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
 * The one way a price is written on the storefront: "Rs. 1,200" (whole rupees; paisa only when present, "Rs. 99.50").
 * The formatting itself lives in `lib/currency.ts` (fixed locale, thousands grouping); this name stays because every
 * storefront screen already imports it. Accepts the strings the API returns ("950.00").
 */
export function formatRs(amount: number | string | null | undefined): string {
  return formatPrice(amount);
}
