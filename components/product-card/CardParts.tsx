"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { formatRs } from "@/lib/shipping";
import { badgeColorClass } from "@/lib/badges";
import { StarRow } from "@/components/SVGs";
import { QuickAddButton, WishListButton } from "@/components/Buttons";
import type { CardPriceViewOf } from "@/hooks/useCardPriceView";
import type { Product } from "@/types/api";
import {
  badgeInitial,
  badgeAnimate,
  outOfStockVariant,
  hoverActionsTransition,
  categoryVariant,
  ratingsVariant,
  discountVariant,
} from "@/lib/productCardAnimations";

/**
 * The pieces the grid, carousel and list product cards have in common (spec 058 F1). Each card keeps its own layout
 * and hands in the class names that are its own, so what a shopper sees does not change.
 */

/** Up to two badges, each sliding in a little after the one before. */
export function CardBadges({
  badges,
  containerClass,
  pillClass,
}: {
  badges: string[] | undefined;
  containerClass: string;
  pillClass: string;
}) {
  if (!badges || badges.length === 0) return null;
  return (
    <div className={containerClass}>
      {badges.slice(0, 2).map((badge, idx) => (
        <motion.span
          key={badge}
          initial={badgeInitial}
          animate={badgeAnimate}
          transition={{
            duration: 0.4,
            delay: 0.1 + idx * 0.1,
            ease: [0.34, 1.56, 0.64, 1],
          }}
          className={`${badgeColorClass(badge)} ${pillClass}`}
        >
          {badge}
        </motion.span>
      ))}
    </div>
  );
}

/** The veil over the photo of a product that is out of stock. */
export function OutOfStockOverlay({
  overlayClass,
  pillClass,
}: {
  overlayClass: string;
  pillClass: string;
}) {
  return (
    <motion.div {...outOfStockVariant} className={overlayClass}>
      <span className={pillClass}>Out of Stock</span>
    </motion.div>
  );
}

/** The first photo of the product, or the placeholder; how it loads and what size it asks for is the card's. */
export function CardImage({
  product,
  loading,
  fetchPriority,
  sizes,
}: {
  product: Product;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "auto";
  sizes: string;
}) {
  return (
    <div className="relative w-full h-full overflow-hidden">
      <Image
        src={product.images?.[0]?.url || "/placeholder-product.svg"}
        alt={product.name}
        fill
        loading={loading}
        fetchPriority={fetchPriority}
        className="object-contain transition-transform duration-700 ease-out group-hover:scale-110 will-change-transform"
        sizes={sizes}
      />
    </div>
  );
}

/** The first category, how many more there are, or "Uncategorized". */
export function CardCategories({
  categories,
  wrapClass,
  sizeClass,
}: {
  categories: Product["categories"];
  wrapClass: string;
  sizeClass: string;
}) {
  return (
    <motion.div {...categoryVariant} className={wrapClass}>
      {categories && categories.length > 0 ? (
        <>
          <span
            className={`font-body ${sizeClass} text-ibd-navy uppercase tracking-widest transition-colors duration-300 hover:text-ibd-dark`}
          >
            {categories[0].category.name}
          </span>
          {categories.length > 1 && (
            <span className={`font-body ${sizeClass} text-gray-500 uppercase tracking-widest`}>
              +{categories.length - 1}
            </span>
          )}
        </>
      ) : (
        <span className={`font-body ${sizeClass} text-gray-400 uppercase tracking-widest`}>
          Uncategorized
        </span>
      )}
    </motion.div>
  );
}

/** The stars and the number of reviews; the list card spells it "(12 reviews)". */
export function CardRating({
  product,
  wrapClass,
  size,
  reviewsSuffix = "",
}: {
  product: Product;
  wrapClass: string;
  size?: "sm";
  reviewsSuffix?: string;
}) {
  return (
    <motion.div {...ratingsVariant} className={wrapClass}>
      <StarRow
        rating={
          typeof product.averageRating === "number"
            ? product.averageRating
            : parseFloat(String(product.averageRating || "0"))
        }
        size={size}
      />
      <span className="font-body text-xs text-gray-500">
        ({product.totalReviews}
        {`${reviewsSuffix})`}
      </span>
    </motion.div>
  );
}

/** The old price with its percentage off, the price (with "From" for options) and the sale's end day. */
export function CardPrice({
  view,
  columnClass,
  wasRowClass,
  wasClass,
  percentClass,
  priceClass,
}: {
  view: CardPriceViewOf;
  columnClass: string;
  wasRowClass: string;
  wasClass: string;
  percentClass: string;
  priceClass: string;
}) {
  const { amount, from, was, percentOff, endsLabel } = view;
  return (
    <div className={columnClass}>
      {was !== null && (
        <div className={wasRowClass}>
          <span className={wasClass}>{formatRs(was)}</span>
          <motion.span {...discountVariant} className={percentClass}>
            {percentOff}% OFF
          </motion.span>
        </div>
      )}

      <span className={priceClass}>
        {from && <span className="font-normal text-xs text-gray-500 mr-1">From</span>}
        {formatRs(amount)}
      </span>

      {endsLabel && <span className="font-body text-xs text-ibd-clay-dark">{endsLabel}</span>}
    </div>
  );
}

/** The Quick add and wishlist bar that slides up over the photo on hover or keyboard focus (grid and carousel). */
export function HoverActions({
  product,
  hovered,
  onHoverChange,
}: {
  product: Product;
  hovered: boolean;
  onHoverChange: (hovered: boolean) => void;
}) {
  return (
    <motion.div
      initial={false}
      animate={{
        y: hovered ? 0 : "100%",
        opacity: hovered ? 1 : 0,
      }}
      transition={hoverActionsTransition}
      onFocusCapture={() => onHoverChange(true)}
      onBlurCapture={() => onHoverChange(false)}
      className="absolute bottom-0 inset-x-0 z-20 bg-ibd-navy/90 backdrop-blur-sm flex"
    >
      <QuickAddButton product={product} />
      <WishListButton product={product} type="grid" />
    </motion.div>
  );
}
