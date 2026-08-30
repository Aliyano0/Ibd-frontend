/**
 * Checkout-specific TypeScript types
 */

export type CheckoutStep = 'shipping' | 'payment' | 'review';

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
  method: 'cod' | 'bank_transfer';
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

export interface CheckoutFormData {
  shipping: ShippingFormData;
  billing: BillingFormData | null;
  useSeparateBilling: boolean;
  payment: PaymentFormData;
  shippingMethodId: string;
  promo: PromoFormData;
  guest: GuestFormData;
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
  strength: 'weak' | 'fair' | 'good' | 'strong';
}

export interface OrderSubmissionResult {
  success: boolean;
  orderNumber?: string;
  orderId?: string;
  error?: string;
}
