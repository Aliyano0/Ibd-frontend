/**
 * Google Maps listing facts shown on the site (spec 043).
 *
 * Single source of truth — update here when the listing changes (supplied by the owner, 2026-10-11).
 * Deliberately NOT used in structured data: self-served LocalBusiness ratings are not
 * rich-result eligible and mismatched markup risks a manual action.
 */
export const GOOGLE_REVIEWS = {
  rating: 4.6,
  count: 95,
  url: "https://share.google/OL4GavrL9M03aWRV7",
} as const;
