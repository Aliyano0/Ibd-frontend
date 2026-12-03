import { SLUG_PATTERN, campaignWindowProblem, dealStatus, type DealStatus } from "@/lib/deals";
import type { AdminCampaign, AdminKit, KitPartInput } from "@/types/deals";

/**
 * Pure helpers for the kit screens (frontend spec 054 FE 5, backend spec 057 §6).
 * The API checks every rule again and decides every figure; these only give a person the message early.
 */

export const MAX_KIT_PARTS = 20;
export const MAX_PART_QUANTITY = 100;
export const MAX_KIT_IMAGES = 5;

/** How a part with options is sold: the admin fixes one option, or the shopper picks. */
export type PartMode = "plain" | "fixed" | "chosen";

export interface PartDraft {
  /** Local key so a row keeps its place while the admin edits */
  key: string;
  productId: string;
  productName: string;
  mode: PartMode;
  variantId: string;
  quantity: string;
}

/**
 * Status in the list. A kit's start and end are both optional (no start: available as soon as it is on),
 * so an empty start counts as already begun.
 */
export function kitStatus(
  kit: Pick<AdminKit, "startsAt" | "endsAt" | "isActive" | "archivedAt" | "campaignId">,
  opts: { now?: number; typeOn: boolean; campaign?: AdminCampaign | null },
): DealStatus {
  return dealStatus(
    { ...kit, startsAt: kit.startsAt ?? "1970-01-01T00:00:00.000Z" },
    {
      typeOn: opts.typeOn,
      ...(opts.now === undefined ? {} : { now: opts.now }),
      ...(opts.campaign === undefined ? {} : { campaign: opts.campaign }),
    },
  );
}

/** The API's part list for a draft. Mode `plain` sends neither option field. */
export function draftsToItems(rows: PartDraft[]): KitPartInput[] {
  return rows.map((r) => ({
    productId: r.productId,
    quantity: Number(r.quantity),
    ...(r.mode === "fixed" && r.variantId ? { variantId: r.variantId } : {}),
    ...(r.mode === "chosen" ? { shopperChoosesOption: true } : {}),
  }));
}

/** Draft rows for a saved kit (editing or after a copy). */
export function partsToDrafts(parts: AdminKit["parts"]): PartDraft[] {
  return parts.map((p, i) => ({
    key: `saved-${p.id ?? i}`,
    productId: p.productId,
    productName: p.productName,
    mode: p.shopperChoosesOption ? "chosen" : p.variantId ? "fixed" : "plain",
    variantId: p.variantId ?? "",
    quantity: String(p.quantity),
  }));
}

/** "Notebook × 2, Bag × 1" for a list row. */
export function partsSummary(parts: Array<{ productName: string; quantity: number }>): string {
  return parts.map((p) => `${p.productName} × ${p.quantity}`).join(", ");
}

export interface KitFormInput {
  name: string;
  slug: string;
  price: number;
  rows: PartDraft[];
  startsAt: string | null;
  endsAt: string | null;
  /** Which products turned out to have active options (loaded) — a part on such a product must be fixed or chosen */
  productHasOptions: (productId: string) => boolean | null;
}

/** Checks a kit form before it is sent. Returns the first problem, or null. */
export function validateKitForm(
  input: KitFormInput,
  campaign?: Pick<AdminCampaign, "startsAt" | "endsAt" | "isActive"> | null,
): string | null {
  if (!input.name.trim()) return "Give the kit a name.";
  if (!input.slug) return "Enter a page address.";
  if (!SLUG_PATTERN.test(input.slug)) return "Use lowercase letters, numbers and hyphens only.";
  if (!Number.isFinite(input.price) || input.price <= 0) return "Enter a kit price above 0.";
  if (input.rows.length === 0) return "Add at least one product to the kit.";
  if (input.rows.length > MAX_KIT_PARTS) return `A kit holds at most ${MAX_KIT_PARTS} products.`;

  const seen = new Set<string>();
  for (const row of input.rows) {
    const q = Number(row.quantity);
    if (!Number.isInteger(q) || q < 1 || q > MAX_PART_QUANTITY) {
      return `${row.productName}: quantity must be a whole number from 1 to ${MAX_PART_QUANTITY}.`;
    }
    // The API refuses the same product twice in one kit.
    if (seen.has(row.productId)) {
      return `${row.productName} is in the kit twice. Raise its quantity instead.`;
    }
    seen.add(row.productId);
    const hasOptions = input.productHasOptions(row.productId);
    if (hasOptions === null) return `Still loading the options of ${row.productName}. One moment.`;
    if (hasOptions && row.mode === "plain") {
      return `${row.productName} has options: fix one or let the shopper choose.`;
    }
    if (row.mode === "fixed" && !row.variantId) {
      return `${row.productName}: pick which option the kit contains.`;
    }
  }

  const start = input.startsAt ? new Date(input.startsAt).getTime() : null;
  const end = input.endsAt ? new Date(input.endsAt).getTime() : null;
  if (start !== null && end !== null && end <= start) return "The end must be after the start.";
  if (campaign) {
    // A kit with no start takes the campaign's, so only a start that is given can fall outside it.
    return campaignWindowProblem(
      "kit",
      input.startsAt ?? campaign.startsAt,
      input.endsAt,
      campaign,
    );
  }
  return null;
}

/** "Saves Rs. 150" / "No saving" wording for the list and the preview. */
export function savingText(saving: number | null, formatMoney: (n: number) => string): string {
  return saving !== null && saving > 0
    ? `shoppers save ${formatMoney(saving)}`
    : "no saving against the parts' prices";
}
