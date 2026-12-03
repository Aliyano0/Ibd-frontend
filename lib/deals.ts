import type {
  AdminCampaign,
  AdminSale,
  QuantityDealInput,
  QuantityScope,
  QuantityTier,
  SaleDiscountType,
  SaleInput,
  SaleTargets,
  SkippedReason,
  SpendDealInput,
} from "@/types/deals";

/**
 * Helpers for the deals dashboard (frontend spec 054 FE 1).
 *
 * Dates are stored in UTC and entered and shown in Pakistan time (UTC+5, no daylight saving). A window
 * includes its start and excludes its end, the same rule the backend prices by.
 */

const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

/** ISO (UTC) → the `YYYY-MM-DDTHH:mm` a datetime-local input shows, in Pakistan time. "" for none. */
export function isoToPktInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  return new Date(t + PKT_OFFSET_MS).toISOString().slice(0, 16);
}

/** A datetime-local value read as Pakistan time → ISO (UTC). `null` when empty or invalid. */
export function pktInputToIso(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const t = Date.parse(`${value}:00.000Z`);
  if (Number.isNaN(t)) return null;
  return new Date(t - PKT_OFFSET_MS).toISOString();
}

const PKT_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "15 Apr 2026, 12:00 am", Pakistan time. */
export function formatPkt(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return PKT_FORMAT.format(date)
    .replace(/\bam\b/i, "am")
    .replace(/\bpm\b/i, "pm");
}

/** "15 Apr 2026, 12:00 am → 30 Apr 2026, 11:59 pm" or "from … (no end)". */
export function formatWindow(startsAt: string, endsAt: string | null): string {
  return endsAt
    ? `${formatPkt(startsAt)} to ${formatPkt(endsAt)}`
    : `From ${formatPkt(startsAt)}, no end date`;
}

export type DealStatus = "live" | "scheduled" | "ended" | "off" | "typeOff" | "archived";

export const STATUS_LABELS: Record<DealStatus, string> = {
  live: "Live",
  scheduled: "Scheduled",
  ended: "Ended",
  off: "Off",
  typeOff: "Type switched off",
  archived: "Archived",
};

interface Windowed {
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  archivedAt: string | null;
}

const windowState = (item: Pick<Windowed, "startsAt" | "endsAt">, now: number) => {
  if (now < new Date(item.startsAt).getTime()) return "scheduled" as const;
  if (item.endsAt && now >= new Date(item.endsAt).getTime()) return "ended" as const;
  return "live" as const;
};

/**
 * Where a deal stands now. Archived and off come first; then the window; a deal that would be live
 * but whose type is switched off in Admin → Features reads "Type switched off". A sale inside a
 * campaign is also held by the campaign's own switch and window (backend spec 057 §3).
 */
export function dealStatus(
  item: Windowed,
  opts: { now?: number; typeOn: boolean; campaign?: Windowed | null },
): DealStatus {
  const now = opts.now ?? Date.now();
  if (item.archivedAt) return "archived";
  if (!item.isActive) return "off";
  if (opts.campaign) {
    if (opts.campaign.archivedAt || !opts.campaign.isActive) return "off";
    const campaignWindow = windowState(opts.campaign, now);
    if (campaignWindow !== "live") return campaignWindow;
  }
  const own = windowState(item, now);
  if (own !== "live") return own;
  return opts.typeOn ? "live" : "typeOff";
}

/** "20% off" or "Rs. 125 off" — the caller passes the shared rupee formatter. */
export function discountLabel(
  sale: Pick<AdminSale, "discountType" | "value">,
  formatMoney: (n: number) => string,
): string {
  return sale.discountType === "PERCENTAGE"
    ? `${sale.value}% off`
    : `${formatMoney(sale.value)} off`;
}

/** "2 categories, 1 brand, 3 products" for the list. */
export function targetsSummary(targets: SaleTargets): string {
  const part = (n: number | undefined, one: string, many: string) =>
    n ? `${n} ${n === 1 ? one : many}` : null;
  return (
    [
      part(targets.categories?.length, "category", "categories"),
      part(targets.brands?.length, "brand", "brands"),
      part(targets.products?.length, "product", "products"),
    ]
      .filter(Boolean)
      .join(", ") || "No targets"
  );
}

export const SKIPPED_REASON_LABELS: Record<SkippedReason, string> = {
  zero_or_below: "the discount would take the price to zero or below",
  already_lower: "its price is already lower",
  out_of_range: "the value is out of range for it",
};

/** Lowercase letters, numbers and hyphens, as the API requires. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const hasTargets = (t: SaleTargets) =>
  (t.products?.length ?? 0) + (t.categories?.length ?? 0) + (t.brands?.length ?? 0) > 0;

/**
 * Checks a sale form before it is sent. The server checks everything again; these are the messages a person
 * can fix at once. Returns the first problem, or null.
 */
export function validateSaleForm(
  input: Omit<SaleInput, "startsAt"> & { startsAt: string | null },
  campaign?: Pick<AdminCampaign, "startsAt" | "endsAt" | "isActive"> | null,
): string | null {
  if (!input.name.trim()) return "Give the sale a name.";
  if (!Number.isFinite(input.value) || input.value <= 0) return "Enter a discount above 0.";
  if (input.discountType === "PERCENTAGE" && (input.value < 1 || input.value > 90)) {
    return "A percentage must be between 1 and 90.";
  }
  if (!hasTargets(input.targets)) return "Pick at least one category, brand or product.";
  if (!input.startsAt) return "Choose when the sale starts.";
  const start = new Date(input.startsAt).getTime();
  const end = input.endsAt ? new Date(input.endsAt).getTime() : null;
  if (end !== null && end <= start) return "The end must be after the start.";
  if (campaign) {
    if (!campaign.isActive) return "That campaign is switched off.";
    if (start < new Date(campaign.startsAt).getTime())
      return "The sale starts before its campaign.";
    const campaignEnd = campaign.endsAt ? new Date(campaign.endsAt).getTime() : null;
    if (campaignEnd !== null && (end === null ? false : end > campaignEnd)) {
      return "The sale ends after its campaign.";
    }
    if (campaignEnd !== null && start >= campaignEnd)
      return "The sale starts after its campaign ends.";
  } else if (end === null) {
    return "A sale on its own needs an end date.";
  }
  return null;
}

/** Checks a campaign form. Returns the first problem, or null. */
export function validateCampaignForm(input: {
  name: string;
  slug: string;
  startsAt: string | null;
  endsAt: string | null;
}): string | null {
  if (!input.name.trim()) return "Give the campaign a name.";
  if (!input.slug) return "Enter a page address.";
  if (!SLUG_PATTERN.test(input.slug)) return "Use lowercase letters, numbers and hyphens only.";
  if (!input.startsAt) return "Choose when the campaign starts.";
  if (!input.endsAt) return "Choose when the campaign ends.";
  if (new Date(input.endsAt).getTime() <= new Date(input.startsAt).getTime()) {
    return "The end must be after the start.";
  }
  return null;
}

// ─── Quantity deals and spend and save (FE 4) ───────────────────────────────────────────────

type CampaignWindow = Pick<AdminCampaign, "startsAt" | "endsAt" | "isActive">;

/** A deal inside a campaign must sit inside the campaign's window (backend spec 057 §3). Null when it does. */
export function campaignWindowProblem(
  what: string,
  startIso: string,
  endIso: string | null,
  campaign: CampaignWindow | null | undefined,
): string | null {
  if (!campaign) return null;
  if (!campaign.isActive) return "That campaign is switched off.";
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : null;
  if (start < new Date(campaign.startsAt).getTime())
    return `The ${what} starts before its campaign.`;
  const campaignEnd = campaign.endsAt ? new Date(campaign.endsAt).getTime() : null;
  if (campaignEnd !== null && start >= campaignEnd) {
    return `The ${what} starts after its campaign ends.`;
  }
  if (campaignEnd !== null && end !== null && end > campaignEnd) {
    return `The ${what} ends after its campaign.`;
  }
  return null;
}

export const QUANTITY_SCOPE_LABELS: Record<QuantityScope, string> = {
  SAME_PRODUCT: "Same product (all options count together)",
  MIXED_GROUP: "Mixed group (any items it reaches count together)",
};

export const QUANTITY_SCOPE_SHORT: Record<QuantityScope, string> = {
  SAME_PRODUCT: "same product",
  MIXED_GROUP: "mixed group",
};

/** "10% off" or "Rs. 50 off each" for one tier. */
export function tierDiscountLabel(
  tier: Pick<QuantityTier, "type" | "value">,
  formatMoney: (n: number) => string,
): string {
  return tier.type === "PERCENTAGE" ? `${tier.value}% off` : `${formatMoney(tier.value)} off each`;
}

/** "3+: 10% off · 6+: 20% off" for the list. */
export function tiersSummary(tiers: QuantityTier[], formatMoney: (n: number) => string): string {
  return [...tiers]
    .sort((a, b) => a.minQuantity - b.minQuantity)
    .map((t) => `${t.minQuantity}+: ${tierDiscountLabel(t, formatMoney)}`)
    .join(" · ");
}

/** The tiers as typed in the form, before they become numbers. */
export interface TierDraft {
  minQuantity: string;
  type: SaleDiscountType;
  value: string;
}

export const MAX_TIERS = 10;

/** First problem in the tier rows, or null. Mirrors the API so the message comes before the round trip. */
export function validateTierDrafts(rows: TierDraft[]): string | null {
  if (rows.length === 0) return "Add at least one tier.";
  if (rows.length > MAX_TIERS) return `Use at most ${MAX_TIERS} tiers.`;
  const parsed: QuantityTier[] = [];
  for (const [i, row] of rows.entries()) {
    const n = i + 1;
    const min = Number(row.minQuantity);
    const value = Number(row.value);
    if (row.minQuantity.trim() === "" || !Number.isInteger(min) || min < 2 || min > 1000) {
      return `Tier ${n}: the minimum quantity must be a whole number from 2 to 1000.`;
    }
    if (row.value.trim() === "" || !Number.isFinite(value) || value <= 0) {
      return `Tier ${n}: enter a discount above 0.`;
    }
    if (row.type === "PERCENTAGE" && (value < 1 || value > 90)) {
      return `Tier ${n}: a percentage must be between 1 and 90.`;
    }
    parsed.push({ minQuantity: min, type: row.type, value });
  }
  const sorted = [...parsed].sort((a, b) => a.minQuantity - b.minQuantity);
  for (let i = 1; i < sorted.length; i++) {
    const lower = sorted[i - 1]!;
    const higher = sorted[i]!;
    if (lower.minQuantity === higher.minQuantity)
      return "Two tiers have the same minimum quantity.";
    if (lower.type === higher.type && higher.value < lower.value) {
      return "A higher tier must not give a smaller discount than a lower tier.";
    }
  }
  return null;
}

/** Checks a quantity deal form before it is sent. First problem, or null. */
export function validateQuantityDealForm(
  input: Omit<QuantityDealInput, "startsAt"> & { startsAt: string | null },
  tierRows: TierDraft[],
  campaign?: CampaignWindow | null,
): string | null {
  if (!input.name.trim()) return "Give the deal a name.";
  if (!hasTargets(input.targets)) return "Pick at least one category, brand or product.";
  const tierProblem = validateTierDrafts(tierRows);
  if (tierProblem) return tierProblem;
  if (!input.startsAt) return "Choose when the deal starts.";
  const end = input.endsAt ? new Date(input.endsAt).getTime() : null;
  if (end !== null && end <= new Date(input.startsAt).getTime()) {
    return "The end must be after the start.";
  }
  return campaignWindowProblem("deal", input.startsAt, input.endsAt ?? null, campaign);
}

/** "Spend Rs. 3,000, save Rs. 200" or "Spend Rs. 3,000, save 10% (up to Rs. 500)". */
export function spendDealLabel(
  deal: Pick<SpendDealInput, "minimum" | "discountType" | "value" | "maximum">,
  formatMoney: (n: number) => string,
): string {
  const saving =
    deal.discountType === "PERCENTAGE"
      ? `${deal.value}%${deal.maximum ? ` (up to ${formatMoney(deal.maximum)})` : ""}`
      : formatMoney(deal.value);
  return `Spend ${formatMoney(deal.minimum)}, save ${saving}`;
}

/** Checks a spend and save form before it is sent. First problem, or null. */
export function validateSpendDealForm(
  input: Omit<SpendDealInput, "startsAt"> & { startsAt: string | null },
  campaign?: CampaignWindow | null,
): string | null {
  if (!input.name.trim()) return "Give the deal a name.";
  if (!Number.isFinite(input.minimum) || input.minimum <= 0) {
    return "Enter a minimum spend above 0.";
  }
  if (!Number.isFinite(input.value) || input.value <= 0) return "Enter a saving above 0.";
  if (input.discountType === "PERCENTAGE" && (input.value < 1 || input.value > 90)) {
    return "A percentage must be between 1 and 90.";
  }
  if (input.maximum != null) {
    if (input.discountType !== "PERCENTAGE") {
      return "A maximum saving only makes sense for a percentage deal.";
    }
    if (!Number.isFinite(input.maximum) || input.maximum <= 0) {
      return "A maximum saving must be above 0.";
    }
  }
  if (!input.startsAt) return "Choose when the deal starts.";
  const end = input.endsAt ? new Date(input.endsAt).getTime() : null;
  if (end !== null && end <= new Date(input.startsAt).getTime()) {
    return "The end must be after the start.";
  }
  return campaignWindowProblem("deal", input.startsAt, input.endsAt ?? null, campaign);
}
