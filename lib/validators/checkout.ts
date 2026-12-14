/**
 * Shared Checkout Validation Schemas
 * Used by both frontend (client-side validation) and backend (API validation)
 */

import { resolveRegion } from "@/lib/deliveryRegions";
import { z } from "zod";

// ═══════════════════════════════════════════════════════════════
// Phone Number Utilities
// ═══════════════════════════════════════════════════════════════

/**
 * Normalize Pakistani phone number to E.164 format
 * Examples:
 *   03001234567 -> +923001234567
 *   +923001234567 -> +923001234567
 *   923001234567 -> +923001234567
 */
export const normalizePhone = (phone: string): string => {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, "");

  // Handle Pakistani numbers
  if (digits.startsWith("92")) {
    // Already has country code
    return `+${digits}`;
  } else if (digits.startsWith("0")) {
    // Remove leading 0, add country code
    return `+92${digits.substring(1)}`;
  } else if (digits.length === 10) {
    // Assume Pakistani number without country code or leading 0
    return `+92${digits}`;
  }

  return `+${digits}`;
};

/**
 * Format phone number for display
 * +923001234567 -> +92 300 123 4567
 */
export const formatPhoneDisplay = (phone: string): string => {
  const normalized = normalizePhone(phone);

  // Format as +92 3XX XXX XXXX
  if (normalized.startsWith("+92")) {
    const digits = normalized.substring(3);
    if (digits.length === 10) {
      return `+92 ${digits.substring(0, 3)} ${digits.substring(3, 6)} ${digits.substring(6)}`;
    }
  }

  return normalized;
};

// ═══════════════════════════════════════════════════════════════
// Validation Schemas
// ═══════════════════════════════════════════════════════════════

/**
 * Shipping Address Schema
 */
export const shippingAddressSchema = z.object({
  fullName: z.string().min(3, "Name must be at least 3 characters").max(100, "Name is too long"),

  email: z.string().email("Please enter a valid email address").toLowerCase(),

  phoneNumber: z
    .string()
    .transform(normalizePhone)
    .refine((val) => /^\+92[0-9]{10}$/.test(val), "Invalid Pakistani phone number"),

  addressLine1: z
    .string()
    .min(10, "Please provide a complete street address")
    .max(200, "Address is too long"),

  addressLine2: z.string().max(200, "Address is too long").optional(),

  city: z.string().min(2, "Please enter a valid city name").max(100, "City name is too long"),

  state: z
    .string()
    .refine((state) => resolveRegion(state, "") !== null, "Please select a province"),

  postalCode: z
    .string()
    .regex(/^[0-9]{5}$/, "Postal code must be 5 digits")
    .length(5, "Postal code must be 5 digits"),

  country: z.string().default("Pakistan"),
});

/**
 * Payment Method Schema
 */
export const paymentMethodSchema = z.enum(["COD", "BANK_TRANSFER"], {
  message: "Invalid payment method",
});

/**
 * Bank/Wallet Account Schema (spec 023/039)
 */
export const paymentAccountSchema = z.enum(["bank", "easypaisa", "jazzcash", "nayapay"]);

/**
 * Create Order Schema
 */
export const createOrderSchema = z
  .object({
    // Shipping address (required)
    shippingAddress: shippingAddressSchema,

    // Billing address (optional if same as shipping)
    billingAddress: shippingAddressSchema.optional(),
    sameAsShipping: z.boolean().default(false),

    // Payment
    paymentMethod: paymentMethodSchema,

    // Bank transfer fields (Spec 023/039)
    paymentAccountSelected: paymentAccountSchema.optional(),
    receiptToken: z.string().optional(),

    // Shipping method
    shippingMethodId: z.string().min(1, "Please select a shipping method"),

    // Promo code (optional)
    promoCode: z.string().optional(),

    // Guest checkout fields
    guestEmail: z.string().email().optional(),
    guestPhone: z.string().optional(),

    // Account creation for guest
    createAccount: z.boolean().optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number")
      .optional(),

    // Order validation
    expectedTotal: z.number().positive().optional(),

    // Bot detection
    _honeypot: z.string().max(0, "Invalid submission").optional(),
  })
  // Bank transfer orders must carry an account selection and a pre-uploaded receipt token
  .superRefine((data, ctx) => {
    if (data.paymentMethod === "BANK_TRANSFER") {
      if (!data.paymentAccountSelected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["paymentAccountSelected"],
          message:
            "Bank transfer requires selecting an account (bank, easypaisa, jazzcash, nayapay)",
        });
      }
      if (!data.receiptToken) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["receiptToken"],
          message: "Bank transfer requires an uploaded payment receipt",
        });
      }
    }
  });

// ═══════════════════════════════════════════════════════════════
// TypeScript Types
// ═══════════════════════════════════════════════════════════════

export type ShippingAddress = z.infer<typeof shippingAddressSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type PaymentAccount = z.infer<typeof paymentAccountSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

// ═══════════════════════════════════════════════════════════════
// Frontend Form Types
// ═══════════════════════════════════════════════════════════════

/**
 * Shipping form state (before normalization)
 */
export interface ShippingFormState {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  saveAddress: boolean;
}

/**
 * Form validation errors
 */
export type ShippingFormErrors = Partial<Record<keyof ShippingFormState, string>>;

/**
 * Payment form state
 */
export interface PaymentFormState {
  method: "cod" | "bank_transfer";
}
