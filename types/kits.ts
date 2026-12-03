/**
 * Kits on the shop (frontend spec 054 FE 5b, backend spec 057 BE 4a and 4b).
 * The API decides every price and every stock figure; these types only describe what it sends.
 */

/** An option a shopper may choose for a part. `inStock` means it holds this kit's quantity of the part. */
export interface PublicKitOption {
  id: string;
  name: string;
  attributes: unknown;
  inStock: boolean;
}

export interface PublicKitPart {
  /** The kit's part id: what `choices` is keyed by */
  id: string | null;
  productId: string;
  productName: string;
  productSlug: string;
  image: string | null;
  quantity: number;
  shopperChoosesOption: boolean;
  variantId: string | null;
  variantName: string | null;
  /** The options to choose from, for a part the shopper chooses */
  options: PublicKitOption[];
}

/** `GET /kits` and `GET /kits/slug/:slug` */
export interface PublicKit {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  images: string[];
  price: number;
  endsAt: string | null;
  /** Address of the campaign page the kit belongs to (spec 054 FE 5c); null for a kit outside any campaign */
  campaignSlug: string | null;
  /** Every part active and in stock */
  available: boolean;
  /** Whole kits the stock allows */
  availableQuantity: number;
  /** What the shopper saves against buying the parts one by one; null unless above zero */
  saving: number | null;
  singleUnitTotal: number;
  parts: PublicKitPart[];
}

/** Part id → the option chosen for it. Only parts the shopper chooses have an entry. */
export type KitChoices = Record<string, string>;

/** What the quote, the cart and the order take for a kit line. */
export interface KitRequest {
  kitId: string;
  quantity: number;
  choices?: KitChoices;
}

export type KitIssueReason =
  | "KIT_UNAVAILABLE"
  | "PRODUCT_UNAVAILABLE"
  | "OPTION_REQUIRED"
  | "OPTION_UNAVAILABLE"
  | "OUT_OF_STOCK";

export interface KitIssue {
  reason: KitIssueReason;
  message: string;
  partId?: string;
}

/** A kit line as the quote (`quote.kits[]`) and the account cart (`cart.kits[]`) show it. */
export interface QuoteKit {
  /** Position of the line in the request's `kits` list */
  index: number;
  kitId: string;
  name: string | null;
  slug: string | null;
  quantity: number;
  /** The set price of one kit */
  kitPrice: number;
  /** `kitPrice` × `quantity`; 0 when the kit could not be resolved */
  lineTotal: number;
  /** The same parts bought one by one at their regular prices */
  regularTotal: number;
  /** Only above zero */
  saving: number | null;
  images: string[];
  endsAt: string | null;
  /** Nothing is wrong: the kit is live, every choice is made and the stock covers it */
  available: boolean;
  issues: KitIssue[];
  /** The parts across all `quantity` kits, with the option each resolved to */
  parts: Array<{
    partId: string;
    productId: string;
    variantId: string | null;
    name: string;
    variantName: string | null;
    quantity: number;
    inStock: boolean;
  }>;
}

/** A kit line in the signed-in shopper's cart (`GET /cart` → `kits[]`). */
export interface ServerCartKit extends QuoteKit {
  /** The cart line id, for `PUT` and `DELETE /cart/kits/:id` */
  id: string;
  choices: KitChoices | null;
}
