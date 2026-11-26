/**
 * Shared animation variants for product card components
 * Used by ProductCarouselCard, ProductGridCard, and ProductListCard
 *
 * Hoisted to module level to prevent object recreation on every render
 */

// Card hover animation (grid/carousel: -8px lift)
export const cardHoverVariant = {
  y: -8,
  transition: {
    duration: 0.3,
    ease: [0.34, 1.56, 0.64, 1] as const,
  },
} as const;

// Card hover animation (list view: -4px lift)
export const cardHoverVariantList = {
  y: -4,
  transition: {
    duration: 0.3,
    ease: [0.34, 1.56, 0.64, 1] as const,
  },
} as const;

// Badge animations
export const badgeInitial = { opacity: 0, x: -10 } as const;
export const badgeAnimate = { opacity: 1, x: 0 } as const;

// Out of stock overlay
export const outOfStockVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3 },
} as const;

// Hover actions transition
export const hoverActionsTransition = {
  duration: 0.4,
  ease: [0.25, 0.46, 0.45, 0.94] as const,
} as const;

// Category section fade-in
export const categoryVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.05 },
} as const;

// Product name fade-in
export const nameVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.1 },
} as const;

// Ratings section fade-in
export const ratingsVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.15 },
} as const;

// Price section fade-in
export const priceVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.2 },
} as const;

// Discount badge pop animation
export const discountVariant = {
  initial: { scale: 0.8, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: {
    duration: 0.4,
    delay: 0.25,
    ease: [0.34, 1.56, 0.64, 1] as const,
  },
} as const;
