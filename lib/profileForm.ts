import { normalizePhone } from "@/lib/validators/checkout";

export interface ProfileFieldErrors {
  name?: string;
  phone?: string;
}

/**
 * The ways shoppers write a phone number, turned into the only form the profile API takes (`+923001234567`).
 * Null when it is not a phone number. Without a `+` or `00` it must be a Pakistani one.
 */
export function apiPhone(typed: string): string | null {
  const value = typed.trim();
  if (!/^\+?[\d\s().-]+$/.test(value)) return null;

  const digits = value.replace(/\D/g, "");
  const international = value.startsWith("+")
    ? `+${digits}`
    : value.startsWith("00")
      ? `+${digits.slice(2)}`
      : null;
  // "+92 0300 …" keeps the local zero by mistake
  const phone = (international ?? normalizePhone(value)).replace(/^\+920/, "+92");

  if (phone.startsWith("+92")) return /^\+92[1-9]\d{8,9}$/.test(phone) ? phone : null;
  return international && /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

/**
 * What the settings form sends (spec 055): either the data, or what is wrong with which field. An account may
 * have no phone, so an empty field is then left out; a saved number cannot be erased. A saved value that is not a
 * phone number is left alone while the shopper does not touch it, so it never blocks a change of name.
 */
export function checkProfileForm(
  form: { name: string; phone: string },
  savedPhone: string,
): { errors: ProfileFieldErrors; data?: { fullName: string; phoneNumber?: string } } {
  const errors: ProfileFieldErrors = {};
  const fullName = form.name.trim();
  if (fullName.length < 2) errors.name = "Enter your full name (at least 2 characters).";

  const typed = form.phone.trim();
  const saved = savedPhone.trim();
  const phoneNumber = typed ? apiPhone(typed) : null;
  if (!typed && saved) errors.phone = "Enter your phone number. It can't be left empty.";
  else if (typed && !phoneNumber && typed !== saved) {
    errors.phone = "Enter a phone number like 0300 1234567 or +92 300 1234567.";
  }

  if (errors.name || errors.phone) return { errors };
  return { errors, data: { fullName, ...(phoneNumber ? { phoneNumber } : {}) } };
}
