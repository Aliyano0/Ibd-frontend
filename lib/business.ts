/**
 * Shop details shown on the homepage and footer (spec 043). Single source of truth —
 * matches the About page and the structured data.
 */
export const STORE = {
  name: "Iqbal Book Depot",
  foundedYear: 1975,
  addressLines: ["QTR 43/1 4/D Landhi 6, Karachi", "Sindh 75160, Pakistan"],
  hours: ["Mon – Sun: 10am – 10pm", "Friday: 12pm – 6pm"],
  phoneDisplay: "+92 333 2359864",
  phoneTel: "+923332359864",
  email: "info@iqbalbookdepot.com",
  /**
   * Google Maps embed for the shop ("Share → Embed a map"). Its origin must stay allowed in the
   * `frame-src` directive of `lib/csp.ts` (`GOOGLE_MAPS_EMBED_ORIGIN`), or the browser blocks it.
   */
  mapEmbedUrl:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3620.932534500056!2d67.1719035!3d24.8319807!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3eb33a63e0a04287%3A0xee92916c2f135387!2sIqbal%20Book%20Depot%20Landhi!5e0!3m2!1sen!2s!4v1791684278303!5m2!1sen!2s",
} as const;

/**
 * Standard delivery window in Karachi, in business days (owner decision, 2026-10-11).
 * Keep the **Standard Delivery** shipping method's description in Admin → Shipping in step with it —
 * the cart and checkout show that text from the database.
 */
export const STANDARD_DELIVERY_DAYS = "2–4";

/** Whole years the shop has been trading. */
export function yearsInBusiness(now: Date = new Date()): number {
  return now.getFullYear() - STORE.foundedYear;
}
