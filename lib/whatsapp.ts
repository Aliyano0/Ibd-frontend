/**
 * WhatsApp deep links (spec 043 D5).
 *
 * The messages are deliberately generic — customers may want any product in bulk, so we never
 * name one. The blank fields are for the customer to fill in before sending.
 */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923332359864";

export const WHATSAPP_MESSAGES = {
  bulk: [
    "Assalam o Alaikum! I'd like a quote for a bulk order.",
    "",
    "Items: ",
    "Quantity: ",
    "Delivery area: ",
  ].join("\n"),
  schoolList: [
    "Assalam o Alaikum! I'd like to order a school supply list.",
    "",
    "School & class: ",
    "(I'll send the list here)",
  ].join("\n"),
  ruralDelivery: [
    "Assalam o Alaikum! Do you deliver to my area, and how can I pay?",
    "",
    "Village / town: ",
    "District & province: ",
  ].join("\n"),
  trackOrder: [
    "Assalam o Alaikum! I can't find my order number.",
    "",
    "Name: ",
    "Email used at checkout: ",
  ].join("\n"),
} as const;

/** `https://wa.me/<number>`, with the message pre-filled when one is given. */
export function whatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Digits only, with Pakistan's country code: 0300… / 300… / +92 300… / 0092 300… all become 92300… */
export function whatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith("92")) return digits;
  if (digits.startsWith("0")) return `92${digits.slice(1)}`;
  if (/^3\d{9}$/.test(digits)) return `92${digits}`;
  return digits;
}

/** A WhatsApp chat with a customer, with the message filled in for staff to check and send. */
export const customerWhatsAppUrl = (phone: string, message: string): string =>
  `https://wa.me/${whatsAppDigits(phone)}?text=${encodeURIComponent(message)}`;
