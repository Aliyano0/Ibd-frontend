/**
 * Feature flags configuration
 *
 * Centralized feature flag management using environment variables.
 * Allows toggling features on/off without code changes.
 */

export const features = {
  /**
   * Checkout Gate (Login/Guest Fork)
   *
   * Shows a fork at checkout entry for unauthenticated users:
   * - Login path: For returning customers with saved info
   * - Guest path: For new customers or quick checkout
   *
   * Enable: NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=true
   * Disable: NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=false (default)
   */
  checkoutGate: process.env.NEXT_PUBLIC_ENABLE_CHECKOUT_GATE === 'true',

  /**
   * Bulk / school-list quote form (spec 043)
   *
   * Shows the "Request a quote" buttons and the /bulk-order page. Turn on only after the backend's
   * `POST /inquiries` endpoint (backend spec 045) is deployed; WhatsApp ordering works either way.
   *
   * Enable: NEXT_PUBLIC_ENABLE_QUOTE_FORM=true
   * Disable: NEXT_PUBLIC_ENABLE_QUOTE_FORM=false (default)
   */
  quoteForm: process.env.NEXT_PUBLIC_ENABLE_QUOTE_FORM === 'true',
} as const;

/** Shorthand for the quote-form flag used by the hero and the homepage bulk band. */
export const QUOTE_FORM_ENABLED = features.quoteForm;

/**
 * Type-safe feature flag access
 */
export type FeatureFlags = typeof features;

/**
 * Check if a feature is enabled
 */
export function isFeatureEnabled(feature: keyof FeatureFlags): boolean {
  return features[feature];
}
