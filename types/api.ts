// API Response Types for Iqbal Book Depot Backend

import { StaticImageData } from "next/image";

// ─── Base API Response Types ───────────────────────────────────────────

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  meta?: PaginationMeta;
  error?: {
    code?: string;
    details?: any;
  };
}

export interface ApiError {
  success: false;
  message: string;
  error: {
    code: string;
    details?: any;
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

export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  role: UserRole;
  isEmailVerified: boolean;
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
  productId: string;
  categoryId: string;
  createdAt: string;
  category: Category;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  badges: string[];
  inStock: boolean;
  sku: string;
  price: string | number;
  originalPrice?: string | number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isLocallyManufactured: boolean;
  isActive: boolean;
  categories: ProductCategory[];
  images: ProductImage[];
  variants: ProductVariant[];
  specifications: ProductSpecification[];
  averageRating: string | number | null;
  totalReviews: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  productId: string;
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

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  sku: string;
  price: string | number;
  originalPrice?: string | number;
  stockQuantity: number;
  attributes: Record<string, string> | string;
  isActive?: boolean;
  isDefault?: boolean;
  sortOrder?: number;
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

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  order?: number;
  displayOrder?: number;
  isActive: boolean;
  parent?: Category | null;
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
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  isLocallyManufactured?: boolean;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  includeInactive?: boolean; // Allow admins to see soft-deleted products
  sortBy?: 'price_asc' | 'price_desc' | 'newest' | 'popular' | 'rating';
}

// ─── Review Types ──────────────────────────────────────────────────────

export interface Review {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  title?: string;
  comment?: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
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
  sortOrder?: 'asc' | 'desc';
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
  createdAt?: string;
  updatedAt?: string;
}

export interface AddToCartData {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface UpdateCartItemData {
  quantity: number;
}

export interface CartResponse {
  cart: {
    id: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
  };
  items: CartItem[];
  summary: {
    subtotal: number;
    totalItems: number;
  };
}

// ─── Order Types ───────────────────────────────────────────────────────

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PAYMENT_REJECTED';

export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'PAYFAST_ONLINE';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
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
  tax?: string | number;
  shippingCost?: string | number;
  total: string | number;
  notes?: string;
  adminNotes?: string | null;
  trackingNumber?: string;
  estimatedDelivery?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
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
  };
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
  };
}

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
  price: number;
  product?: Product;
  variant?: ProductVariant | null;
  createdAt?: string;
}

export interface OrderAddress {
  fullName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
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

export interface OrderFilters extends PaginationParams {
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  startDate?: string;
  endDate?: string;
  userId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ─── Bank Transfer Payment Types (Spec 023/039) ────────────────────────

/** Wallet/bank account selectable at checkout */
export type PaymentAccount = 'bank' | 'easypaisa' | 'jazzcash' | 'nayapay';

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
  resourceType: 'image' | 'raw';
  accountUsed: PaymentAccount | null;
  uploadedAt: string;
}

// ─── Draft Order Types (Spec 023/039) ──────────────────────────────────

export interface DraftOrderItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface CreateDraftOrderData {
  guestEmail?: string;
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
  sameAsShipping?: boolean;
  items: DraftOrderItem[];
  paymentMethod: 'COD' | 'BANK_TRANSFER';
  paymentAccountSelected?: PaymentAccount;
  subtotal: number;
  shippingCost?: number;
  discountAmount?: number;
  total: number;
  promoCode?: string;
  shippingMethodId?: string;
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
}

export interface DraftResumeChange {
  type: 'price' | 'stock' | 'unavailable' | 'promo' | 'shipping';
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
    shippingAddress: OrderAddress;
    billingAddress: OrderAddress;
    items: DraftOrderItem[];
    paymentMethod: 'COD' | 'BANK_TRANSFER';
    paymentAccountSelected: PaymentAccount | null;
    promoCode: string | null;
    shippingMethodId: string | null;
    createdAt: string;
    expiresAt: string;
  };
  revalidated: {
    items: ResumedDraftItem[];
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
  customer: {
    id: string | null;
    fullName: string;
    email: string | null;
    isGuest: boolean;
  };
  total: number;
  paymentAccountUsed: string | null;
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
  customer: {
    id: string | null;
    fullName: string;
    email: string | null;
    isGuest: boolean;
  };
  amount: number;
  status: 'approved' | 'rejected';
  rejectedReason: string | null;
  receiptUrl: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
}

export interface VerificationHistoryResponse {
  history: VerificationHistoryEntry[];
  pagination: PaginationMeta;
}

export interface VerificationHistoryFilters extends PaginationParams {
  status?: 'all' | 'approved' | 'rejected';
  dateFrom?: string;
  dateTo?: string;
}

// ─── Promo Code Types ──────────────────────────────────────────────────

export interface PromoCodeValidationResult {
  valid: boolean;
  message?: string;
  promoCodeId?: string;
  code?: string;
  discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT';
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
  createdAt?: string;
  updatedAt?: string;
}

// ─── Admin Dashboard Types ─────────────────────────────────────────────

export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface DashboardStats {
  period: ReportPeriod;
  dateRange: {
    from: string;
    to: string;
  };
  orders: {
    total: number;
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  revenue: {
    total: number;
    currency: string;
  };
  customers: {
    total: number;
    new: number;
  };
  lowStockCount: number;
  recentOrders: Order[];
  topSellingProducts: TopSellingProduct[];
}

export interface TopSellingProduct {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    stockQuantity: number;
  };
  totalQuantitySold: number;
  totalOrders: number;
}

export interface LowStockProduct extends Product {
  stockStatus: 'LOW_STOCK' | 'OUT_OF_STOCK';
}

export interface SalesReport {
  period: ReportPeriod;
  dateRange: {
    from: string;
    to: string;
  };
  summary: {
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    ordersByStatus: Record<OrderStatus, number>;
    ordersByPaymentMethod: Record<PaymentMethod, number>;
  };
  orders: Order[];
}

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
    status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  }>;
}

export interface CustomerReport {
  period: ReportPeriod;
  dateRange: {
    from: string;
    to: string;
  };
  summary: {
    totalCustomers: number;
    activeCustomers: number;
    customersWithOrders: number;
    totalRevenue: number;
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
  sortOrder?: 'asc' | 'desc';
}

// ─── Error Code Types ──────────────────────────────────────────────────

export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  INSUFFICIENT_STOCK = 'INSUFFICIENT_STOCK',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  NETWORK_ERROR = 'NETWORK_ERROR',
}

// ─── API Client Error Class ────────────────────────────────────────────

export class ApiClientError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiClientError';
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
  /** False when the product was deactivated after being saved */
  available: boolean;
}
