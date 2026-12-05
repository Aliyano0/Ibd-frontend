/**
 * Checkout-specific TypeScript types
 */

import type { PaymentAccount, XpayIntentResponse, XpayMethod } from "@/types/api";

export type CheckoutStep = "shipping" | "payment" | "review";

export interface ShippingFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  saveAddress: boolean;
}

export interface BillingFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface PaymentFormData {
  method: "cod" | "bank_transfer" | "xpay";
  /** Selected bank/wallet account — set when method is bank_transfer */
  account: PaymentAccount | null;
  /**
   * Selected XPay method — set when method is xpay (spec 041 §6.3).
   *
   * Owned by the payment panel, not by this form object: the panel is the only
   * writer (see `XPayPaymentPanel`), and the value here is just the default the
   * panel starts from.
   */
  xpayMethod?: XpayMethod;
}

export interface PromoFormData {
  code: string | null;
  applied: boolean;
}

export interface GuestFormData {
  createAccount: boolean;
  password: string;
  honeypot: string;
}

/**
 * Uploaded payment receipt state (spec 039).
 * `token` is the opaque receiptToken returned by the backend after a
 * successful pre-upload — never decoded or displayed client-side.
 */
export interface ReceiptState {
  token: string;
  fileType: string;
  fileName: string;
  uploadedAt: string;
}

export interface CheckoutFormData {
  shipping: ShippingFormData;
  billing: BillingFormData | null;
  useSeparateBilling: boolean;
  payment: PaymentFormData;
  shippingMethodId: string;
  promo: PromoFormData;
  guest: GuestFormData;
  receipt: ReceiptState | null;
}

export interface ShippingFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  postalCode?: string;
}

export interface BillingFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  postalCode?: string;
}

export interface GuestFormErrors {
  password?: string;
}

export interface CheckoutErrors {
  shipping?: ShippingFormErrors;
  billing?: BillingFormErrors;
  payment?: Record<string, string>;
  guest?: GuestFormErrors;
}

export interface PasswordValidation {
  isValid: boolean;
  errors: string[];
  strength: "weak" | "fair" | "good" | "strong";
}

export interface OrderSubmissionResult {
  success: boolean;
  orderNumber?: string;
  /** Short number shown to the customer (spec 046); `orderNumber` stays the secret reference */
  displayNumber?: string;
  orderId?: string;
  error?: string;
  /** True when the order request got no answer, so the order may or may not exist (spec 061) */
  connectionLost?: boolean;
  /** True when the backend rejected the receipt token (invalid or expired) */
  receiptExpired?: boolean;
  /**
   * True when the order was created but is **not yet paid** and the caller must
   * open the embedded payment panel (spec 041 §3.1/§8).
   *
   * Set for `xpay` submissions only: the order exists in `PENDING`, so a redirect
   * to a success screen would be a lie and would make the customer think they had
   * paid. The cart is kept for the same reason (§6.5).
   */
  needsPayment?: boolean;
}

/**
 * Embedded-payment panel state machine (spec 041 §6.2).
 *
 * A discriminated union rather than a bag of booleans, so an impossible
 * combination (`paid` with no intent, `failed` with no reason) cannot be
 * represented. `useXPayPayment` is the only writer.
 *
 * Two invariants carried by the shape itself:
 *
 *  - `unavailable` is **not** a variant of `failed` — a gateway or CDN problem
 *    must never read as "your payment was rejected" (§8.1, §8.5).
 *  - `pending` is terminal-ish but not a failure — a webhook may still arrive
 *    (§4.5), so the customer is told "still confirming", never "failed".
 */
export type XPayPanelState =
  /** Lazy-loading the SDK; no PaymentIntent exists yet */
  | { kind: "initializing" }
  /**
   * Element mounted; readiness governs the Pay Now button. Nothing charged.
   *
   * `afterFailure` is set when the customer reached this form by pressing **Try payment
   * again** (§8.4): the retry no longer submits by itself, so this flag is what lets the
   * panel say why the failure view it was just on has been replaced — while the details
   * the customer already typed are still in the element, ready to review or change.
   */
  | { kind: "ready"; intent: null; afterFailure?: boolean }
  /** Pay Now clicked — creating the PaymentIntent */
  | { kind: "preparing" }
  /** `confirmPayment()` in flight */
  | { kind: "submitting"; intent: XpayIntentResponse }
  /** G6 — the bank/issuer prompt is on screen and we are waiting on a human */
  | { kind: "actionRequired"; intent: XpayIntentResponse; method: XpayMethod }
  /**
   * Submitted; polling our own status for the real outcome.
   *
   * `intent` is nullable on purpose, and that is a deliberate deviation from the
   * spec's literal shape (§6.2). Two real paths reach `confirming` without a
   * PaymentIntent id: `INTENT_IN_PROGRESS` (another tab already holds the per-order
   * lock, so we never received one) and the A5/C1 recovery path after a refresh
   * (the id only ever lived in memory). In both cases the poll resolves by **order**
   * instead, which is exactly what `getOrderPaymentStatus` exists for. Giving those
   * paths their own state would duplicate the polling and the UI for no gain.
   */
  | { kind: "confirming"; intent: XpayIntentResponse | null }
  /** `intent` nullable for the same reason as `confirming` — PAID can be learned by order */
  | {
      kind: "paid";
      intent: XpayIntentResponse | null;
      orderNumber: string;
      displayNumber?: string | null;
      amount: number;
    }
  /** Not a failure — an attempt may still be settling. `intent` nullable as above. */
  | { kind: "pending"; intent: XpayIntentResponse | null; orderNumber: string }
  | {
      kind: "failed";
      intent: XpayIntentResponse | null;
      failureCode: string;
      message: string;
      /** Backend request id, rendered as "Reference: req_…" (§5.2c / D2) */
      reference?: string;
      /** Seconds until retrying is allowed (§5.2c / D4) */
      retryAfter?: number;
    }
  /** Breaker open or the SDK/CDN failed to load — never `failed` (§8.1) */
  | { kind: "unavailable"; reason: "gateway" | "sdk" };
