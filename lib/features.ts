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
} as const;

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
