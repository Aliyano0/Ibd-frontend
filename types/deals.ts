/**
 * Timed discounts and campaigns (frontend spec 054, backend spec 057).
 * Shapes of the admin API answers. Dates are ISO strings in UTC.
 */

export type SaleDiscountType = "PERCENTAGE" | "FIXED_AMOUNT";

export interface SaleTargets {
  products?: string[];
  categories?: string[];
  brands?: string[];
}

export interface AdminCampaign {
  id: string;
  name: string;
  slug: string;
  title: string | null;
  intro: string | null;
  heroImage: string | null;
  heroColor: string | null;
  bannerText: string | null;
  showOnHomepage: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  archivedAt: string | null;
  saleCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSale {
  id: string;
  name: string;
  discountType: SaleDiscountType;
  value: number;
  targets: SaleTargets;
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  campaignId: string | null;
  archivedAt: string | null;
  affectedProductCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Body for creating a campaign (PUT accepts any subset). Optional text fields accept null. */
export interface CampaignInput {
  name: string;
  slug: string;
  title?: string | null;
  intro?: string | null;
  heroImage?: string | null;
  heroColor?: string | null;
  bannerText?: string | null;
  showOnHomepage?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  startsAt: string;
  endsAt?: string | null;
}

/** Body for creating a sale and for the preview (identical). */
export interface SaleInput {
  name: string;
  discountType: SaleDiscountType;
  value: number;
  targets: SaleTargets;
  campaignId?: string | null;
  startsAt: string;
  endsAt?: string | null;
}

export type SkippedReason = "zero_or_below" | "already_lower" | "out_of_range";

export interface SalePreview {
  affectedProducts: Array<{
    productId: string;
    productName: string;
    oldPrice: number;
    newPrice: number;
    savings: number;
    dealEndsAt: string | null;
  }>;
  skippedProducts: Array<{ productId: string; productName: string; reason: SkippedReason }>;
  overlappingSales: Array<{ saleId: string; saleName: string; productId: string }>;
}

/** A campaign as the shop sees it (`GET /campaigns`, `/campaigns/slug/:slug`). `ended` pages stay up (FE 3). */
export interface PublicCampaign {
  id: string;
  name: string;
  slug: string;
  title: string | null;
  intro: string | null;
  heroImage: string | null;
  heroColor: string | null;
  bannerText: string | null;
  showOnHomepage: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  status: "live" | "ended";
}

/** One entry of `GET /campaigns/slugs`: what the `/<slug>` route checks before it asks for a campaign. */
export interface CampaignSlugEntry {
  slug: string;
  status: "live" | "ended";
  endsAt: string | null;
}

// ─── Quantity deals and spend and save (FE 4, backend spec 057 BE 3a) ───────────────────────

export type QuantityScope = "SAME_PRODUCT" | "MIXED_GROUP";

export interface QuantityTier {
  minQuantity: number;
  type: SaleDiscountType;
  value: number;
}

export interface AdminQuantityDeal {
  id: string;
  name: string;
  scope: QuantityScope;
  targets: SaleTargets;
  tiers: QuantityTier[];
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  campaignId: string | null;
  archivedAt: string | null;
  affectedProductCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Body for creating a quantity deal and for its preview (identical). */
export interface QuantityDealInput {
  name: string;
  scope: QuantityScope;
  targets: SaleTargets;
  tiers: QuantityTier[];
  campaignId?: string | null;
  startsAt: string;
  endsAt?: string | null;
}

export interface QuantityDealPreview {
  deal: { name: string; scope: QuantityScope; targets: SaleTargets; tiers: QuantityTier[] };
  affectedProducts: Array<{
    productId: string;
    productName: string;
    regularPrice: number;
    /** `unitPrice` is null where the tier would take the price to zero */
    tierPrices: Array<{ minQuantity: number; unitPrice: number | null }>;
    saleIsLower: boolean;
  }>;
  skippedProducts: Array<{ productId: string; productName: string; reason: SkippedReason }>;
  overlappingDeals: Array<{ dealId: string; dealName: string }>;
  warnings: string[];
}

export interface AdminSpendDeal {
  id: string;
  name: string;
  minimum: number;
  discountType: SaleDiscountType;
  value: number;
  maximum: number | null;
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  campaignId: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SpendDealInput {
  name: string;
  minimum: number;
  discountType: SaleDiscountType;
  value: number;
  /** Percentage deals only; null for none */
  maximum?: number | null;
  campaignId?: string | null;
  startsAt: string;
  endsAt?: string | null;
}

export interface SpendDealPreview {
  deal: SpendDealInput & { isActive: boolean };
  examples: Array<{
    /** The full-price basket total this example is worked at: 1x, 2x and 5x the minimum */
    fullPriceTotal: number;
    saving: number;
    bestOtherSaving: number;
    bestOtherName: string | null;
    wins: boolean;
  }>;
  overlappingDeals: Array<{ dealId: string; dealName: string; minimum: number }>;
  warnings: string[];
}

// ─── Kits (FE 5, backend spec 057 BE 4a) ─────────────────────────────────────────────────────

/** An active option a shopper may choose for a part. */
export interface KitPartOption {
  id: string;
  name: string;
  attributes: unknown;
  regularPrice: number;
  salePrice: number | null;
  stockQuantity: number;
  inStock: boolean;
}

/** One part of a kit with today's prices and stock (`id` is null while previewing). */
export interface KitPartView {
  id: string | null;
  productId: string;
  productName: string;
  productSlug: string;
  image: string | null;
  productActive: boolean;
  quantity: number;
  shopperChoosesOption: boolean;
  variantId: string | null;
  variantName: string | null;
  /** The active options a shopper chooses from (only for a part the shopper chooses) */
  options: KitPartOption[];
  regularUnitPrice: number;
  bestUnitPrice: number;
  stock: number;
  available: boolean;
  optionsDiffer: boolean;
}

/** The figures the API works out for a kit, saved or proposed. */
export interface KitFigures {
  parts: KitPartView[];
  regularTotal: number;
  singleUnitTotal: number;
  /** Only above zero; otherwise null */
  saving: number | null;
  /** Whole kits the stock allows (the tightest part) */
  availableQuantity: number;
  available: boolean;
  warnings: string[];
}

export interface AdminKit extends KitFigures {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  images: string[];
  price: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  campaignId: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface KitPartInput {
  productId: string;
  /** A fixed option; leave out for a product without options or when the shopper chooses */
  variantId?: string | null;
  shopperChoosesOption?: boolean;
  quantity: number;
}

/** Body for creating a kit and for its preview (identical). PUT accepts any subset; `items` replaces all parts. */
export interface KitInput {
  name: string;
  slug: string;
  description?: string | null;
  images?: string[];
  price: number;
  items: KitPartInput[];
  startsAt?: string | null;
  endsAt?: string | null;
  campaignId?: string | null;
}

export interface KitPreview extends KitFigures {
  kit: {
    name: string;
    slug: string;
    price: number;
    startsAt: string | null;
    endsAt: string | null;
  };
}
