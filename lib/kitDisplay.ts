import { saleEndsLabel, saleHasEnded } from "@/lib/saleDisplay";
import { MAX_KITS_PER_LINE } from "@/lib/cartKits";
import type { PublicKit } from "@/types/kits";

/**
 * How a kit shows on the shop (frontend spec 054 FE 5b). The API decides every price and stock figure; this only
 * chooses the words. A kit page can be served from a cache, so the browser clock (`now`, null until mounted) hides
 * a kit whose end has passed, the same rule sale prices follow.
 */

export const kitPath = (slug: string) => `/kits/${slug}`;

/** "Notebook × 2, Bag × 1" for a card. */
export function kitContentsText(kit: Pick<PublicKit, "parts">): string {
  return kit.parts.map((p) => `${p.productName} × ${p.quantity}`).join(", ");
}

export type KitBuyState =
  /** Can be bought now */
  | { kind: "ready"; max: number }
  /** The end has passed (cached page) */
  | { kind: "ended" }
  /** A part is switched off or out of stock */
  | { kind: "unavailable" };

/** Whether the kit can be added, and how many kits at most (the stock, never above the per-line limit). */
export function kitBuyState(kit: PublicKit, now: number | null): KitBuyState {
  if (saleHasEnded(kit.endsAt, now)) return { kind: "ended" };
  if (!kit.available || kit.availableQuantity < 1) return { kind: "unavailable" };
  return { kind: "ready", max: Math.min(MAX_KITS_PER_LINE, kit.availableQuantity) };
}

/** "Ends 15 April" / "Ends today"; null for a kit with no end. */
export const kitEndsLabel = (kit: Pick<PublicKit, "endsAt">, now: number | null) =>
  saleEndsLabel(kit.endsAt, now);

/** The kits still on offer for the list, using the browser clock for an end that has just passed. */
export const liveKits = (kits: PublicKit[], now: number | null): PublicKit[] =>
  kits.filter((kit) => !saleHasEnded(kit.endsAt, now));

/** The kits that belong to one campaign page (spec 054 FE 5c), in the order the API lists them. */
export const kitsForCampaign = (kits: PublicKit[], campaignSlug: string): PublicKit[] =>
  kits.filter((kit) => kit.campaignSlug === campaignSlug);
