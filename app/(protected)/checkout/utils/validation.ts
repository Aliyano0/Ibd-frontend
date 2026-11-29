/**
 * Validation utilities for checkout forms
 */

import { shippingAddressSchema } from "@/lib/validators/checkout";
import type { ShippingFormData, ShippingFormErrors, PasswordValidation } from "../types";

/**
 * Validate shipping form using Zod schema
 */
export function validateShippingForm(data: ShippingFormData): ShippingFormErrors {
  const result = shippingAddressSchema.safeParse({
    fullName: data.fullName,
    email: data.email,
    phoneNumber: data.phone,
    addressLine1: data.address,
    city: data.city,
    state: data.province,
    postalCode: data.postalCode,
    country: "Pakistan",
  });

  if (result.success) {
    return {};
  }

  const fieldErrors = result.error.flatten().fieldErrors;

  return {
    fullName: fieldErrors.fullName?.[0],
    email: fieldErrors.email?.[0],
    phone: fieldErrors.phoneNumber?.[0],
    address: fieldErrors.addressLine1?.[0],
    city: fieldErrors.city?.[0],
    province: fieldErrors.state?.[0],
    postalCode: fieldErrors.postalCode?.[0],
  };
}

/**
 * Validate password strength and requirements
 */
export function validatePassword(password: string): PasswordValidation {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Must contain at least one uppercase letter");
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Must contain at least one lowercase letter");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("Must contain at least one number");
  }

  // Calculate strength
  let strength: PasswordValidation["strength"] = "weak";

  if (errors.length === 0) {
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const isLongEnough = password.length >= 12;

    if (isLongEnough && hasSpecialChar) {
      strength = "strong";
    } else if (isLongEnough || hasSpecialChar) {
      strength = "good";
    } else {
      strength = "fair";
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    strength,
  };
}
