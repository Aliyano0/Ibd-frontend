// API Response Types for Iqbal Book Depot Backend

import type { KitRequest, QuoteKit, ServerCartKit } from "@/types/kits";

// ─── Base API Response Types ───────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  meta?: PaginationMeta;
  error?: {
    code?: string;
    details?: unknown;
    /**
     * Support correlation id (spec 041 §5.2c / D2), rendered as
     * "Reference: req_…" in the payment failure view.
     *
     * Optional because it is only present when the backend supplies one: the
     * error body is `{ code, details }`, and the request id lives on the server as
     * `req.id`. The payment actions therefore also read an `X-Request-Id`
     * response header when one is echoed, so the contract works either way.
     */
    reference?: string;
  };
}

export interface ApiError {
  success: false;
  message: string;
  error: {
    code: string;
    details?: unknown;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

// ─── User Types ────────────────────────────────────────────────────────

export type UserRole = "USER" | "ADMIN" | "MODERATOR";

export interface User {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  role: UserRole;
  /** Spec 059: the API field name (the type used to say `isEmailVerified`, which is never sent). */
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RegisterData {
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
}

export interface LoginData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

// ─── Address Types ─────────────────────────────────────────────────────

export interface Address {
  id: string;
  userId: string;
  fullName: string;
  /** Matches the backend field name (Address.phoneNumber in the Prisma schema) */
  phoneNumber: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddressData {
  fullName: string;
  /** Matches the backend validator (createAddressSchema.phoneNumber) */
  phoneNumber: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

// ─── Product Types ─────────────────────────────────────────────────────

export interface ProductCategory {
  id: string;
  /** Spec 059: product answers leave these out of each category link. */
  productId?: string;
  categoryId: string;
  createdAt?: string;
  /** Spec 059: product answers embed only id, name and slug. */
  category: CategoryRef;
}

// ─── Brand Types (spec 049) ────────────────────────────────────────────

/** A publisher is a brand of books */
export type BrandType = "BRAND" | "PUBLISHER";

/** The brand named on a product. `isActive` is sent to staff only */
export interface ProductBrand {
  id: string;
  name: string;
  slug: string;
  type: BrandType;
  isActive?: boolean;
}

/** A brand as the admin screens see it, hidden ones included */
export interface Brand {
  id: string;
  name: string;
  slug: string;
  type: BrandType;
  displayOrder: number;
  isActive: boolean;
  /** Active products only */
  productCount: number;
}

/** One choice in the shop's filter panel, with the products it would show */
export interface BrandOption {
  id: string;
  name: string;
  slug: string;
  type: BrandType;
  count: number;
}

/** One step of a quantity deal as the product page shows it. `unitPrice` is null where the step would take the price to zero. */
export interface ProductQuantityTier {
  minQuantity: number;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  unitPrice: number | null;
  /** The same by option id, for a product with options */
  variantUnitPrices?: Record<string, number | null>;
}

export interface ProductQuantityDeal {
  id: string;
  name: string;
  scope: "SAME_PRODUCT" | "MIXED_GROUP";
  endsAt: string | null;
  tiers: ProductQuantityTier[];
}

export interface Product {
  id: string;
  /** `null` without a visible brand; absent from answers that do not name it */
  brand?: ProductBrand | null;
  /** Staff answers only */
  brandId?: string | null;
  /** Can customers add gift wrap to this product? (spec 047; default true) */
  giftWrapAvailable?: boolean;
  name: string;
  slug: string;
  /** `null` for a product saved without one */
  description: string | null;
  badges: string[];
  inStock: boolean;
  sku: string;
  price: string | number;
  originalPrice?: string | number | null;
  /**
   * Timed sale (backend spec 057). `regularPrice` is the normal price, `salePrice` the price while a sale is live
   * (`null` when none), `saleEndsAt` when it ends (ISO, the end moment is not included). Absent from older
   * answers. While a sale is live, `originalPrice` is ignored and `regularPrice` is the struck-through price.
   */
  regularPrice?: number;
  salePrice?: number | null;
  saleEndsAt?: string | null;
  dealName?: string | null;
  /** Live quantity deals reaching this product (product answers only; `[]` or absent when none). Backend spec 057 BE 3b. */
  quantityDeals?: ProductQuantityDeal[];
  stockQuantity: number;
  lowStockThreshold: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  /** The API field name (spec 059: the old `isLocallyManufactured` was never sent). */
  locallyManufactured: boolean;
  isActive: boolean;
  /** `null` when there is nothing to choose (backend spec 051 §7.6); absent from older answers */
  variantOptions?: VariantOptions | null;
  hasVariants?: boolean;
  categories: ProductCategory[];
  images: ProductImage[];
  /** Spec 059: only on single-product answers; product lists do not carry them. */
  variants?: ProductVariant[];
  specifications?: ProductSpecification[];
  averageRating: string | number | null;
  totalReviews: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  /** Spec 059: absent from product-list answers. */
  productId?: string;
  url: string;
  altText?: string;
  order?: number;
  displayOrder?: number;
  createdAt?: string;
  aiAnalysis?: {
    caption?: string;
    qualityScore?: number;
    moderationPassed?: boolean;
    moderationFlags?: string[];
    tags?: string[];
  };
}

export interface ImageUploadResponse {
  success: boolean;
  message: string;
  data: ProductImage[];
}

/** The sizes or colours a product is sold in, summarised for cards */
export interface VariantOptions {
  fromPrice: number;
  priceVaries: boolean;
  /** Lowest option price once a live sale applies; present only when a sale lowers an option (spec 057) */
  fromSalePrice?: number | null;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  sku: string;
  price: string | number;
  originalPrice?: string | number;
  /** Present only on an option a live sale lowers (backend spec 057): its normal price and sale price. */
  regularPrice?: number;
  salePrice?: number | null;
  stockQuantity: number;
  attributes: Record<string, string> | string;
  isActive?: boolean;
  isDefault?: boolean;
  sortOrder?: number;
  /** How many photos the variant has (backend spec 050 Phase 2). The storefront fetches them only when > 0. */
  imageCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductSpecification {
  id: string;
  productId: string;
  key: string;
  value: string;
  createdAt?: string;
}

/** Spec 059: a category as embedded in other answers (product links, a parent). */
export type CategoryRef = Pick<Category, "id" | "name" | "slug"> & Partial<Category>;

/** What the admin product forms send. An update sends only what it changes. */
export interface ProductWriteInput {
  name: string;
  slug?: string;
  description: string;
  sku: string;
  price: number;
  originalPrice?: number;
  stockQuantity: number;
  lowStockThreshold?: number;
  categoryIds: string[];
  brandId?: string | null;
  badges?: string[];
  inStock: boolean;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  locallyManufactured: boolean;
  giftWrapAvailable: boolean;
}

/** What the admin category screens send. An update sends only what it changes. */
export interface CategoryWriteInput {
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  isActive: boolean;
  displayOrder?: number;
  imageUrl?: string | null;
}

/** One variant as the bulk wizard sends it. */
export interface BulkVariantInput {
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
  attributes?: Record<string, string | number>;
  isActive?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  order?: number;
  displayOrder?: number;
  /** Optional photo for the homepage quick-category tiles (backend spec 045 Part B). */
  imageUrl?: string | null;
  isActive: boolean;
  /** Spec 059: the list answers embed only the parent's id, name and slug. */
  parent?: CategoryRef | null;
  children?: Category[];
  _count?: {
    children?: number;
    productCategories?: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

// ─── Product Filter Types ──────────────────────────────────────────────

export interface ProductFilters extends PaginationParams {
  search?: string;
  categoryId?: string;
  categoryIds?: string; // Comma-separated category IDs (backend expands parents to their subcategories)
  brand?: string; // Comma-separated brand slugs: products of any of them (spec 049)
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  isLocallyManufactured?: boolean;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  includeInactive?: boolean; // Allow admins to see soft-deleted products
  sortBy?: "price_asc" | "price_desc" | "newest" | "popular" | "rating";
}

// ─── Review Types ──────────────────────────────────────────────────────

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Review {
  id: string;
  productId: string;
  /** Null for guest reviews created through an emailed invite (spec 056 §3). */
  userId?: string | null;
  rating: number;
  title?: string | null;
  comment?: string | null;
  isVerifiedPurchase: boolean;
  status: ReviewStatus;
  isApproved: boolean;
  /** Display name for guests and accounts — never exposed as a user id on public reads. */
  displayName: string;
  createdAt: string;
  /** Approval list only (backend spec 072): where the review came from, and who made the link. */
  source?: "ORDER" | "EMAIL_LINK" | "STAFF_LINK" | "QUICK_LINK";
  linkCreatedBy?: string | null;
  updatedAt?: string;
  user?: {
    id: string;
    fullName: string;
  };
  product?: {
    id: string;
    name: string;
    slug: string;
    images?: ProductImage[];
  };
}

/** Spec 056 §8 — star breakdown for a product's approved reviews. */
export interface ReviewRatingCount {
  rating: number;
  count: number;
}

export interface ProductReviewsResponse {
  reviews: Review[];
  ratings: ReviewRatingCount[];
  pagination: PaginationMeta;
}

/** Spec 056 §6 — signed-out invite lookup (no email, address, prices or order number). */
export interface ReviewInviteProduct {
  id: string;
  name: string;
  image: string | null;
  option: string | null;
  reviewed: boolean;
}

export interface ReviewInviteLookup {
  /** A quick link has no order (spec 074). Missing from an older backend, which only knows orders. */
  kind?: "ORDER" | "QUICK";
  firstName: string;
  suggestedDisplayName: string;
  expiresAt: string;
  products: ReviewInviteProduct[];
}

/** Backend spec 072: review links made by staff. */
export type ReviewLinkState =
  "NONE" | "EMAIL_WAITING" | "ACTIVE" | "DONE" | "EXPIRED" | "CANCELLED";

/** The answer that makes a link: the only time the link itself is ever sent. */
export interface NewReviewLink {
  url: string;
  expiresAt: string;
  customerName: string | null;
  products: string[];
}

export interface ReviewLinkStatus {
  id: string | null;
  state: ReviewLinkState;
  channel: "EMAIL" | "STAFF" | null;
  createdAt: string | null;
  expiresAt: string | null;
  createdBy: string | null;
  reviewed: number;
  total: number;
}

export interface ReviewLinkListItem extends ReviewLinkStatus {
  id: string;
  customerName: string | null;
  products: string[];
  order: { id: string; displayNumber: string } | null;
}

export interface SubmitInviteReviewData {
  token: string;
  productId: string;
  rating: number;
  title?: string;
  comment?: string;
  displayName: string;
}

export interface CreateReviewData {
  productId: string;
  rating: number;
  title?: string;
  comment?: string;
}

export interface UpdateReviewData {
  rating?: number;
  title?: string;
  comment?: string;
}

export interface ReviewFilters extends PaginationParams {
  rating?: number;
  isVerifiedPurchase?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// ─── Cart Types ────────────────────────────────────────────────────────

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  cartId: string;
  productId: string;
  variantId?: string | null;
  product: Product;
  variant?: ProductVariant | null;
  quantity: number;
  price?: number;
  effectivePrice?: number;
  subtotal?: number;
  itemTotal?: number;
  /** Gift wrap on this line (spec 047); the server only reports it as on while the feature is on */
  giftWrap?: boolean;
  giftMessage?: string | null;
  giftWrapFee?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AddToCartData {
  productId: string;
  variantId?: string;
  quantity: number;
  /** Gift wrap for this line (one fee per line) — spec 047 */
  giftWrap?: boolean;
  giftMessage?: string | null;
}

export interface UpdateCartItemData {
  quantity?: number;
  giftWrap?: boolean;
  giftMessage?: string | null;
}

export interface CartResponse {
  cart: {
    id: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
  };
  items: CartItem[];
  /** Kit lines (spec 057 BE 4b); absent from an older API */
  kits?: ServerCartKit[];
  summary: {
    subtotal: number;
    totalItems: number;
    giftWrapTotal?: number;
    kitsTotal?: number;
  };
}

// ─── Order Types ───────────────────────────────────────────────────────

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED"
  | "PAYMENT_REJECTED";

/**
 * Payment methods accepted by the backend (`prisma/schema.prisma` enum
 * `PaymentMethod`). `PAYFAST_ONLINE` was **renamed in place** to `XPAY_ONLINE`
 * (spec 041 §4.1) — PayFast was never implemented, so keeping the old value here
 * would leave a dead member that no backend can ever return.
 */
export type PaymentMethod = "COD" | "BANK_TRANSFER" | "XPAY_ONLINE";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

// ─── XPay Embedded Gateway Types (Spec 041) ────────────────────────────

/**
 * SDK-side method values — the backend's method registry `sdkValue`
 * (backend §2.7 / G3), **not** our API surface.
 *
 * The union is kept complete even though the MVP only offers `card` +
 * `jazzcash`: the backend decides what may be offered (a method needs
 * `enabled && integrationMode === 'embedded'`), so enabling another one later is
 * a backend config change rather than a frontend release.
 */
export type XpayMethod = "card" | "jazzcash" | "easypaisa" | "googlepay" | "bnpl" | "rtp" | "dqr";

/**
 * Payment codes the panel branches on. Mirrors the backend `ERROR_CODES` payment
 * block (spec 041 §12.1) so a `switch` over them is exhaustiveness-checked: a
 * backend code we forgot to handle is a compile error, not a silent
 * "unexpected error" toast.
 *
 * The granular provider codes exist because a bad API key, a signing bug and a
 * gateway outage need three different runbooks (backend G1) — the UI keeps them
 * distinct for logging while the customer still sees one curated message (§8.3b).
 */
export type XpayFailureCode =
  // Gateway availability
  | "PAYMENT_GATEWAY_DISABLED"
  | "PAYMENT_GATEWAY_UNAVAILABLE"
  | "PAYMENT_GATEWAY_ERROR"
  | "PAYMENT_GATEWAY_MISCONFIGURED"
  | "PAYMENT_ENVIRONMENT_MISMATCH"
  // Order / flow
  | "ORDER_NOT_PAYABLE"
  | "ALREADY_PAID"
  | "INVALID_PAYMENT_METHOD"
  | "UNSUPPORTED_PAYMENT_METHOD"
  | "ATTEMPT_LIMIT_REACHED"
  | "INTENT_IN_PROGRESS"
  | "INDETERMINATE_OUTCOME"
  | "AMOUNT_MISMATCH"
  // Granular provider errors (G1)
  | "INVALID_AUTHENTICATION"
  | "INVALID_SIGNATURE"
  | "INVALID_REQUEST"
  | "PROVIDER_METHOD_NOT_ENABLED"
  | "INVALID_PAYMENT_INTENT"
  | "PROVIDER_RESPONSE_MALFORMED"
  | "PROVIDER_TIMEOUT"
  | "NETWORK_ERROR"
  | "INTERNAL_PAYMENT_ERROR"
  | "AMOUNT_REJECTED_BY_PROVIDER";

/**
 * `GET /payments/xpay/config` — publishable client configuration.
 *
 * Every field here is publishable by design; no gateway secret exists in this
 * shape. `unavailable` mirrors the backend circuit breaker so the checkout can
 * **hide** the online option during an outage instead of letting a shopper fill
 * in a form that cannot succeed.
 */
export interface XpayConfigResponse {
  enabled: boolean;
  /** Breaker OPEN — treat as "temporarily unavailable" */
  unavailable: boolean;
  publishableKey: string;
  accountId: string;
  sdkUrl: string;
  mode: "test" | "live";
  /** SDK values (`XpayMethod`-compatible) this deployment may offer */
  methods: string[];
  currency: "PKR";
}

/**
 * `POST /payments/xpay/intent` (backend `XPayCreateIntentResult`).
 *
 * `clientSecret` / `encryptionKey` are the only credentials that may cross to the
 * browser. They live in React memory for the lifetime of one attempt and are
 * never logged or written to storage (spec 041 §7.5).
 */
export interface XpayIntentResponse {
  paymentIntentId: string;
  clientSecret: string;
  encryptionKey: string;
  piStatus: string;
  paymentMethod: string;
  amount: number;
  currency: string;
  /** 1-based attempt number for this order */
  attempt: number;
}

/**
 * Result of `GET /payments/xpay/:paymentIntentId/status` **and**
 * `GET /payments/xpay/order/:orderId/status`.
 *
 * Both endpoints return the same view by construction on the backend
 * (`buildStatusView`), so they share one type here rather than two that could
 * drift. `paymentStatus` is the order's real state; `piStatus` is the provider's
 * and is informational.
 */
export interface XpayStatusResponse {
  orderId: string;
  orderNumber: string;
  /** Short customer-facing number "IBD-QK418" (spec 046) */
  displayNumber?: string | null;
  orderStatus: string;
  paymentStatus: PaymentStatus;
  piStatus: string | null;
  paidAt: string | null;
  failureCode: string | null;
  failureMessage: string | null;
  attempts: number;
  /** A non-terminal provider attempt exists → "still confirming", never a failure */
  hasLiveAttempt: boolean;
  /** A new intent is both allowed and likely to succeed → offer "Try again" (A5/C1) */
  canRetry: boolean;
  attemptsRemaining: number;
}

/** Spec 055 §5 — the only shipment fields an order answer may expose. */
export interface Shipment {
  courierName: string;
  trackingNumber: string;
  trackingUrl: string | null;
}

/** Spec 055 §5 — fields the staff form sends to PUT .../shipment and the SHIPPED status step. */
export interface ShipmentInput {
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string;
}

export interface Order {
  id: string;
  /** Long unguessable reference — links and payment proof only */
  orderNumber: string;
  /** Short customer-facing number "IBD-QK418" (spec 046) — show this one */
  displayNumber?: string;
  /** `null` for a guest order. */
  userId: string | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  /**
   * When a COD payment was marked collected (admin audit trail). COD orders have
   * no `payment` relation, so this is their paid-at timestamp; bank transfers use
   * `payment.paidAt` instead.
   */
  paymentCollectedAt?: string | null;
  items: OrderItem[];
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
  subtotal: string | number;
  /** Sum of gift-wrap fees, part of `total` (spec 047) */
  giftWrapTotal?: string | number;
  tax?: string | number;
  shippingCost?: string | number;
  /** The region the delivery charge was for (backend spec 063); null on orders priced without regions */
  shippingRegion?: string | null;
  total: string | number;
  notes?: string | null;
  adminNotes?: string | null;
  trackingNumber?: string | null;
  /** Spec 055 §5 — current (newest) shipment; null when none was recorded. */
  shipment?: Shipment | null;
  estimatedDelivery?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  updatedAt: string;
  // Guest checkout fields (null for registered-user orders)
  guestEmail?: string | null;
  guestPhone?: string | null;
  user?: {
    id: string;
    email: string;
    fullName: string;
    phoneNumber: string | null;
  } | null; // Spec 059: null for COD (payment) and guest (user) orders
  // Bank transfer payment details (spec 023/039)
  payment?: {
    id: string;
    accountUsed?: string | null;
    receiptPublicId?: string | null;
    verifiedAt?: string | null;
    verifiedBy?: string | null;
    rejectedReason?: string | null;
    paidAt?: string | null;
    createdAt: string;
  } | null; // Spec 059: null for COD (payment) and guest (user) orders
  /** Order tracking only: false when the shop took the order itself, so there is no receipt to upload */
  receiptUploadAllowed?: boolean;
  // Manual orders (spec 054) — staff answers only; customers never receive these.
  source?: OrderSource;
  channel?: ManualOrderChannel | null;
  createdByStaffId?: string | null;
  createdByStaff?: { id: string; fullName: string } | null;
  /** The delivery method's cost when an admin overrode the fee for this order. */
  listShippingCost?: string | number | null;
  discountAmount?: string | number;
  discountReason?: string | null;
  /**
   * Spec 057 (FE 4c): what sales and quantity deals already took off. It is INSIDE `subtotal` (information only,
   * never subtract it again). `spendDealName` is set when `discountAmount` is a spend and save deal's saving.
   */
  autoDiscountAmount?: string | number;
  autoDiscountName?: string | null;
  spendDealName?: string | null;
}

/** Spec 059: what an order line carries about its product (not a full `Product`). */
export type OrderItemProduct = Pick<Product, "id" | "name" | "slug"> & {
  sku?: string;
  images?: ProductImage[];
};

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId?: string | null;
  productName: string;
  sku: string;
  variantName?: string | null;
  variantAttributes?: Record<string, string> | null;
  quantity: number;
  unitPrice: string | number;
  totalPrice: string | number;
  /** Spec 059: never sent by the API; kept optional for older callers. Read `unitPrice`. */
  price?: number;
  /** Spec 054: catalogue price snapshot when an admin overrode this line's price. */
  listUnitPrice?: string | number | null;
  /**
   * Spec 057 (FE 4c): the regular unit price before any deal, and the deal that set this line's price
   * (`SALE`, `QUANTITY`, or `KIT`). `unitPrice` already holds the deal price.
   */
  regularUnitPrice?: string | number | null;
  dealType?: string | null;
  dealName?: string | null;
  /**
   * Kits: a kit is one line per part, all sharing `kitGroupId`. `totalPrice` is the truth for a part (the kit price
   * split to the paisa), not `unitPrice` × `quantity`. `kitQuantity` is how many kits were bought.
   */
  kitId?: string | null;
  kitName?: string | null;
  kitGroupId?: string | null;
  kitQuantity?: number | null;
  /** Gift wrap (spec 047): fee charged at purchase, the printed message, and when staff wrapped it */
  giftWrap?: boolean;
  giftWrapFee?: string | number;
  giftMessage?: string | null;
  wrappedAt?: string | null;
  product?: OrderItemProduct;
  variant?: ProductVariant | null;
  createdAt?: string;
}

export interface OrderAddress {
  fullName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  /** Spec 059: stored orders can carry `null` (manual orders without one). */
  postalCode: string | null;
  country: string;
}

export interface CreateOrderData {
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
  paymentMethod: PaymentMethod;
  notes?: string;
  sameAsShipping?: boolean;

  // Guest checkout fields
  guestEmail?: string;
  guestPhone?: string;
  guestFullName?: string;
  items?: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
  /** Kits for a guest order (a signed-in shopper's kits come from the account cart) — spec 054 FE 5b */
  kits?: KitRequest[];
  createAccount?: boolean;
  password?: string;
  _honeypot?: string;

  // Promo code and validation fields
  promoCode?: string;
  shippingMethodId?: string;
  expectedTotal?: number;

  // Bank transfer payment (spec 023/039) — required when paymentMethod is BANK_TRANSFER
  paymentAccountSelected?: PaymentAccount;
  receiptToken?: string;
}

// ─── Manual orders (spec 051 / backend 054) ───────────────────────────

export type OrderSource = "WEB" | "MANUAL";

export type ManualOrderChannel = "WHATSAPP" | "MESSENGER" | "PHONE" | "IN_STORE" | "OTHER";

export interface CreateManualOrderItem {
  productId: string;
  variantId?: string;
  quantity: number;
  /** Admins only — omit for a catalogue price. */
  unitPrice?: number;
  giftWrap?: boolean;
  giftMessage?: string;
}

export interface CreateManualOrderData {
  channel: ManualOrderChannel;
  fullName: string;
  phoneNumber: string;
  email?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode?: string;
  items: CreateManualOrderItem[];
  /** Kits at their set price, never hand-priced (spec 054 FE 5c). An order needs at least one item or kit. */
  kits?: Array<{ kitId: string; quantity: number; choices?: Record<string, string> }>;
  shippingMethodId: string;
  /** Admins only — overrides the method's fee for this order. */
  shippingCost?: number;
  /** Admins only. */
  discountAmount?: number;
  discountReason?: string;
  paymentMethod: "COD" | "BANK_TRANSFER";
  paymentReceived?: boolean;
  paymentAccountSelected?: PaymentAccount;
  notes?: string;
  expectedTotal: number;
}

export interface OrderFilters extends PaginationParams {
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  payment?: "collected" | "uncollected";
  startDate?: string;
  endDate?: string;
  userId?: string;
  /** `pending`: a gift wrap still to do; `any`: has gift wrap at all (spec 045 Phase 7b) */
  giftWrap?: "pending" | "any";
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// ─── Bank Transfer Payment Types (Spec 023/039) ────────────────────────

/** Wallet/bank account selectable at checkout */
export type PaymentAccount = "bank" | "easypaisa" | "jazzcash" | "nayapay";

export interface PaymentAccountsResponse {
  bank: {
    name: string;
    title: string;
    accountNumber: string;
    branch: string;
  };
  wallets: {
    easypaisa: string;
    jazzcash: string;
    nayapay: string;
  };
}

/** Response of POST /api/payment/receipts (pre-upload) */
export interface ReceiptUploadResponse {
  receiptToken: string;
  fileType: string;
  expiresAt: string;
}

/** Response of POST /api/orders/:orderId/receipt (re-upload after rejection) */
export interface ReceiptReUploadResponse {
  orderId: string;
  status: OrderStatus;
}

/** Response of GET /api/orders/:orderId/receipt/thumbnail */
export interface ReceiptThumbnailResponse {
  receiptUrl: string;
  resourceType: "image" | "raw";
  accountUsed: PaymentAccount | null;
  uploadedAt: string;
}

// ─── Draft Order Types (Spec 023/039) ──────────────────────────────────

export interface DraftOrderItem {
  productId: string;
  variantId?: string;
  quantity: number;
  giftWrap?: boolean;
  giftMessage?: string | null;
}

export interface CreateDraftOrderData {
  guestEmail?: string;
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
  sameAsShipping?: boolean;
  items: DraftOrderItem[];
  /** Kits in the saved checkout (spec 054 FE 5b); a checkout needs at least one item or kit */
  kits?: KitRequest[];
  paymentMethod: "COD" | "BANK_TRANSFER";
  paymentAccountSelected?: PaymentAccount;
  subtotal: number;
  shippingCost?: number;
  discountAmount?: number;
  total: number;
  promoCode?: string;
  shippingMethodId?: string;
  /** The resume link the shopper opened this checkout with: a save then keeps it working (spec 055 §20) */
  resumeToken?: string;
  _honeypot?: string;
}

export interface DraftOrderSaveResponse {
  draftOrderId: string;
  resumeToken: string;
  expiresAt: string;
}

export interface ResumedDraftItem {
  productId: string;
  variantId: string | null;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  available: boolean;
  giftWrap?: boolean;
  giftWrapFee?: number;
  giftMessage?: string | null;
}

export interface DraftResumeChange {
  type: "price" | "stock" | "unavailable" | "promo" | "shipping" | "giftWrap" | "kit";
  /** For a `kit` change: which kit and why */
  kitId?: string;
  productId?: string;
  variantId?: string;
  available?: boolean;
  old?: number;
  new?: number;
  message?: string;
}

export interface DraftResumeResponse {
  draftOrder: {
    id: string;
    /** The shopper's email, which the address snapshot lacks. Absent from an older API */
    email?: string | null;
    /** Saved on an account: a signed-out shopper is asked to sign in first. Absent from an older API */
    accountCheckout?: boolean;
    shippingAddress: OrderAddress;
    billingAddress: OrderAddress;
    items: DraftOrderItem[];
    /** Absent from an older API */
    kits?: KitRequest[];
    paymentMethod: "COD" | "BANK_TRANSFER";
    paymentAccountSelected: PaymentAccount | null;
    promoCode: string | null;
    shippingMethodId: string | null;
    createdAt: string;
    expiresAt: string;
  };
  revalidated: {
    items: ResumedDraftItem[];
    /** Kit lines priced today, in the order of `draftOrder.kits` (absent from an older API) */
    kits?: QuoteKit[];
    subtotal: number;
    shippingCost: number;
    discountAmount: number;
    total: number;
  };
  changes: DraftResumeChange[];
}

// ─── Admin Payment Verification Types (Spec 023/039) ───────────────────

export interface PendingVerificationOrder {
  id: string;
  orderNumber: string;
  displayNumber?: string;
  customer: {
    id: string | null;
    fullName: string;
    email: string | null;
    isGuest: boolean;
  };
  total: number;
  paymentAccountUsed: string | null;
  /** Spec 054 — MANUAL means the shop entered the transfer; a receipt was never uploaded. */
  source?: OrderSource | null;
  receiptUrl: string | null;
  receiptUploadedAt: string | null;
  createdAt: string;
  items: Array<{
    productName: string;
    variantName: string | null;
    quantity: number;
    price: number;
  }>;
}

export interface PendingVerificationResponse {
  orders: PendingVerificationOrder[];
  pagination: PaginationMeta;
}

export interface VerifyPaymentResult {
  orderId: string;
  status: OrderStatus;
  verifiedAt: string;
}

export interface VerificationHistoryEntry {
  paymentId: string;
  orderId: string;
  orderNumber: string;
  displayNumber?: string;
  customer: {
    id: string | null;
    fullName: string;
    email: string | null;
    isGuest: boolean;
  };
  amount: number;
  status: "approved" | "rejected";
  rejectedReason: string | null;
  /** Spec 054 — a manual order has no customer receipt. */
  source?: OrderSource | null;
  receiptUrl: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
}

export interface VerificationHistoryResponse {
  history: VerificationHistoryEntry[];
  pagination: PaginationMeta;
}

export interface VerificationHistoryFilters extends PaginationParams {
  status?: "all" | "approved" | "rejected";
  dateFrom?: string;
  dateTo?: string;
}

// ─── Promo Code Types ──────────────────────────────────────────────────

export interface PromoCodeValidationResult {
  valid: boolean;
  message?: string;
  promoCodeId?: string;
  code?: string;
  discountType?: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue?: number;
  discountAmount?: number;
}

export interface ValidatePromoCodeData {
  code: string;
  subtotal: number;
}

// ─── CSRF Types ────────────────────────────────────────────────────────

export interface CSRFTokenResponse {
  token: string;
}

// ─── Shipping Method Types ─────────────────────────────────────────────

export interface ShippingMethod {
  id: string;
  name: string;
  code: string;
  description?: string;
  duration: string;
  baseCost: number;
  freeShippingThreshold?: number | null;
  conditionalCost?: number | null;
  isActive?: boolean;
  displayOrder?: number;
  /** Offered for Karachi addresses only (backend spec 063) */
  karachiOnly?: boolean;
  /** False for a method meant only for other regions */
  offeredInKarachi?: boolean;
  /** Charges outside Karachi, one per region the method is offered in */
  rates?: ShippingRate[];
  createdAt?: string;
  updatedAt?: string;
}

/** What a method charges in one region outside Karachi (backend spec 063) */
export interface ShippingRate {
  region: string;
  isActive: boolean;
  charge: number;
  /** null: no free delivery in this region */
  freeShippingThreshold: number | null;
  duration: string;
}

export interface ShippingMethodsResponse {
  shippingMethods: ShippingMethod[];
  /** Delivery is priced by region; absent from an older backend */
  regionalDelivery?: boolean;
}

// ─── Admin Dashboard Types ─────────────────────────────────────────────

export interface LowStockProduct extends Product {
  stockStatus: "LOW_STOCK" | "OUT_OF_STOCK";
}

export interface SalesReport {
  dateRange: { from: string; to: string };
  summary: {
    /** Every order found, whatever its status */
    totalOrders: number;
    /** The orders revenue and the average are made of (backend spec 064 §3) */
    revenueOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    collected: number;
    uncollected: number;
    ordersByStatus: Record<string, number>;
    ordersByPaymentMethod: Record<string, number>;
  };
  orders: Array<{
    id: string;
    orderNumber: string;
    displayNumber?: string;
    status: OrderStatus;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    totalAmount: number;
    /** The account's name, else the one typed at checkout */
    customerName: string;
    itemCount: number;
    createdAt: string;
  }>;
}

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface InventoryReport {
  summary: {
    totalProducts: number;
    totalStockValue: number;
    lowStockProducts: number;
    outOfStockProducts: number;
  };
  products: Array<{
    id: string;
    name: string;
    sku: string;
    category: string;
    price: number;
    stockQuantity: number;
    lowStockThreshold: number;
    stockValue: number;
    status: StockStatus;
  }>;
}

export interface CustomerReport {
  dateRange: { from: string; to: string };
  summary: {
    totalCustomers: number;
    activeCustomers: number;
    customersWithOrders: number;
    totalRevenue: number;
    /** Orders without an account in the period: they are not in the list below */
    guestOrders: number;
    guestRevenue: number;
  };
  customers: Array<{
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    isActive: boolean;
    totalOrders: number;
    ordersInPeriod: number;
    totalReviews: number;
    totalSpent: number;
    averageOrderValue: number;
    joinedAt: string;
  }>;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    orders: number;
    reviews: number;
  };
}

export interface UserListFilters extends PaginationParams {
  search?: string;
  role?: UserRole;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// ─── Error Code Types ──────────────────────────────────────────────────

export enum ErrorCode {
  VALIDATION_ERROR = "VALIDATION_ERROR",
  UNAUTHORIZED = "UNAUTHORIZED",
  FORBIDDEN = "FORBIDDEN",
  NOT_FOUND = "NOT_FOUND",
  DUPLICATE_ENTRY = "DUPLICATE_ENTRY",
  RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED",
  INTERNAL_ERROR = "INTERNAL_ERROR",
  INSUFFICIENT_STOCK = "INSUFFICIENT_STOCK",
  INVALID_TOKEN = "INVALID_TOKEN",
  TOKEN_EXPIRED = "TOKEN_EXPIRED",
  NETWORK_ERROR = "NETWORK_ERROR",
}

// ─── API Client Error Class ────────────────────────────────────────────

export class ApiClientError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

// ─────────────────────────────────────────────────────────────
// Account area — draft recovery & wishlist (Spec 040)
// ─────────────────────────────────────────────────────────────

/** Item inside an active draft summary (BE spec 040 §3.1) */
export interface ActiveDraftItem {
  productId: string;
  variantId: string | null;
  quantity: number;
  /** null when the product was deleted or deactivated since the draft was saved */
  name: string | null;
  slug: string | null;
  image: string | null;
  unavailable: boolean;
}

export interface ActiveDraftSummary {
  draftOrderId: string;
  /** Snapshot count — may exceed `items.length` */
  itemCount: number;
  total: number;
  paymentMethod: PaymentMethod;
  expiresAt: string;
  updatedAt: string;
  items: ActiveDraftItem[];
}

export interface DraftResumeResult {
  resumeToken: string;
  expiresAt: string;
  itemCount: number;
  total: number;
}

/**
 * Server-side wishlist item, joined with current product data. Available only to
 * authenticated customers — guests keep their wishlist in localStorage.
 */
export interface WishlistProductItem {
  id: string;
  productId: string;
  addedAt: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number | null;
  image: string | null;
  stockQuantity: number;
  hasVariants: boolean;
  variantOptions?: VariantOptions | null;
  /** False when the product was deactivated after being saved */
  available: boolean;
}

// ─── Store settings & feature switches (spec 047) ──────────────────────

/** Public view of the shop's optional features */
export interface StoreSettings {
  features: { giftWrap: boolean };
  /** Fee per gift-wrapped product line, in rupees */
  giftWrapFee: number;
}

/** Admin → Features: one switchable feature */
export interface AdminFeature {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  /** An adjustable number for the feature, e.g. the gift-wrap fee */
  setting: { label: string; unit: string; value: number; min: number; max: number } | null;
}

// ─── Admin dashboard overview (backend spec 048) ───────────────────────

/** The dashboard's order list for a filter (backend spec 064) */
export interface DashboardOrders {
  /** How many orders match, and what they add up to; `orders` holds only the newest */
  count: number;
  total: number;
  orders: Array<{
    id: string;
    orderNumber: string;
    displayNumber?: string;
    status: string;
    paymentMethod: string;
    /** Absent from an older backend */
    paymentStatus?: string;
    total: number;
    itemCount: number;
    customerName: string;
    createdAt: string;
  }>;
}

export interface DashboardOverview {
  /** What needs doing now (all-time, not limited to a period) */
  attention: {
    receiptsToVerify: number;
    newOrders: number;
    giftWrapsToDo: number;
    lowStock: number;
    outOfStock: number;
    reviewsPending: number;
  };
  today: { orders: number; revenue: number; yesterdayOrders: number; yesterdayRevenue: number };
  /** One entry per Karachi day, oldest first */
  trend: Array<{ date: string; orders: number; revenue: number }>;
  recentOrders: DashboardOrders["orders"];
  topProducts: Array<{ productId: string; name: string; quantity: number }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    slug: string;
    stockQuantity: number;
    lowStockThreshold: number;
  }>;
  customers: { registeredAccounts: number; guestOrdersLast30Days: number };
}
