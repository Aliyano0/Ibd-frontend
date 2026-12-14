import { DELIVERY_REGIONS, type DeliveryRegion } from "@/lib/deliveryRegions";
import type { ShippingRate } from "@/types/api";

/** The regions priced on their own cards in Admin → Shipping; Karachi uses the method's own fields (spec 060 §3.3). */
export const RATE_REGIONS = DELIVERY_REGIONS.filter((region) => region.code !== "KARACHI");

/** One region's card, as typed. */
export interface RateDraft {
  region: DeliveryRegion;
  offered: boolean;
  charge: string;
  duration: string;
  freeFrom: string;
}

export const toRateDrafts = (rates: ShippingRate[] | undefined): RateDraft[] =>
  RATE_REGIONS.map(({ code }) => {
    const rate = rates?.find((entry) => entry.region === code);
    return {
      region: code,
      offered: rate?.isActive ?? false,
      charge: rate ? String(rate.charge) : "",
      duration: rate?.duration ?? "",
      freeFrom: rate?.freeShippingThreshold != null ? String(rate.freeShippingThreshold) : "",
    };
  });

const amount = (text: string): number | null => {
  const value = Number(text);
  return text.trim() !== "" && Number.isFinite(value) ? value : null;
};

/** What is wrong with a card, or null. A region not offered is only checked when something was typed in it. */
export function rateProblem(draft: RateDraft): string | null {
  const empty = !draft.charge.trim() && !draft.duration.trim() && !draft.freeFrom.trim();
  if (!draft.offered && empty) return null;
  const charge = amount(draft.charge);
  if (charge === null || charge < 0) return "Enter the delivery charge (0 for free).";
  if (charge > 100000) return "The delivery charge is too high.";
  if (draft.duration.trim().length < 3) return "Enter the delivery time, e.g. 3-5 business days.";
  if (draft.freeFrom.trim()) {
    const freeFrom = amount(draft.freeFrom);
    if (freeFrom === null || freeFrom <= 0)
      return "Free delivery from: enter an amount above 0, or leave it empty.";
    if (freeFrom > 1000000) return "The free-delivery amount is too high.";
  }
  return null;
}

/** The rates to send. A region switched off keeps its figures, so it can be offered again without typing them. */
export const toRates = (drafts: RateDraft[]): ShippingRate[] =>
  drafts
    .filter((draft) => draft.offered || draft.charge.trim() !== "")
    .map((draft) => ({
      region: draft.region,
      isActive: draft.offered,
      charge: Number(draft.charge),
      duration: draft.duration.trim(),
      freeShippingThreshold: draft.freeFrom.trim() ? Number(draft.freeFrom) : null,
    }));
