/**
 * Shop details shown on the homepage and footer (spec 043). Single source of truth —
 * matches the About page and the structured data.
 */
export const STORE = {
  name: "Iqbal Book Depot",
  foundedYear: 1975,
  addressLines: ["QTR 43/1 4/D Landhi 6, Karachi", "Sindh 75160, Pakistan"],
  /**
   * As shown on the site. On Friday the shop closes from 1pm to 4pm for prayers (confirmed by the owner, 2026-12-24).
   * When they change, also change `openingHours` below and the emails' copy (backend `email-theme.json`, then the fixture).
   */
  hours: ["Sat – Thu: 10am – 10pm", "Friday: 10am – 1pm, 4pm – 8pm"],
  /** The same hours for structured data, one entry per group of days */
  openingHours: [
    {
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday", "Sunday"],
      opens: "10:00",
      closes: "22:00",
    },
    { dayOfWeek: ["Friday"], opens: "10:00", closes: "13:00" },
    { dayOfWeek: ["Friday"], opens: "16:00", closes: "20:00" },
  ],
  /** The same address in parts, for structured data */
  postalAddress: {
    streetAddress: "QTR 43/1 4/D Landhi 6",
    addressLocality: "Karachi",
    addressRegion: "Sindh",
    postalCode: "75160",
    addressCountry: "PK",
  },
  /** The pin of the shop's Google Maps listing (spec 069 P2). The map below shows the same place */
  geo: { latitude: 24.83198, longitude: 67.1719 },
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

/** Who built the site, credited at the bottom of the footer. Change `href` here to link a portfolio instead */
export const SITE_CREDIT = {
  name: "Muhammad Aliyan",
  href: "https://www.linkedin.com/in/aliyano0/",
} as const;

/** The shop front in Landhi 6 (owner's photo, also kept in specs/044-assets/ibd-shop-image.png) */
export const SHOP_FRONT = {
  src: "https://res.cloudinary.com/dcfbribvg/image/upload/f_auto,q_auto/v1791734334/ibd-shop-image_urvydp.jpg",
  alt: "The Iqbal Book Depot shop front in Landhi 6, Karachi",
  width: 905,
  height: 439,
} as const;

/**
 * Large cities named as examples of where we deliver; delivery itself is all over Pakistan. For lists in a sentence
 * only: a page per city would be a doorway page to Google (spec 069 P3).
 */
export const DELIVERY_CITIES = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Hyderabad",
  "Peshawar",
  "Quetta",
  "Gujranwala",
  "Sialkot",
] as const;

/** "Karachi, Lahore, … and Sialkot" */
export const DELIVERY_CITY_LIST = `${DELIVERY_CITIES.slice(0, -1).join(", ")} and ${DELIVERY_CITIES.at(-1)}`;

/** One id for the shop in all structured data, so search engines see one business */
export const BUSINESS_ID = "https://iqbalbookdepot.com/#business";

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
