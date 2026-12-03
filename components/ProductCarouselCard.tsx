"use client";

import { useState, memo } from "react";
import { formatRs } from "@/lib/shipping";
import { cardPriceView } from "@/lib/saleDisplay";
import { useNow } from "@/hooks/useNow";
import Image from "next/image";
// Spec 047: product links prefetch on hover only, not for every card in view.
import HoverPrefetchLink from "@/components/HoverPrefetchLink";
import { motion } from "motion/react";
import { fadeUp } from "@/lib/animationVariants";
import { AddToCartButton, QuickAddButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { StarRow } from "@/components/SVGs";
import { badgeColorClass } from "@/lib/badges";
import {
  cardHoverVariant,
  badgeInitial,
  badgeAnimate,
  outOfStockVariant,
  hoverActionsTransition,
  categoryVariant,
  nameVariant,
  ratingsVariant,
  priceVariant,
  discountVariant,
} from "@/lib/productCardAnimations";

export default memo(
  function ProductCarouselCard({
    product,
    index,
    fluid = false,
  }: {
    product: Product;
    index: number;
    /** Fill the grid cell (equal-height cards) instead of the fixed carousel width. */
    fluid?: boolean;
  }) {
    const [isHovered, setIsHovered] = useState(false);

    // With sizes or colours, the card shows their lowest price (spec 048)
    const now = useNow();
    const {
      amount: displayPrice,
      from,
      was: originalAmount,
      percentOff,
      endsLabel,
    } = cardPriceView(product, now);

    return (
      <motion.article
        variants={fadeUp}
        custom={index}
        layout
        whileHover={cardHoverVariant}
        onHoverStart={() => setIsHovered(true)}
        onHoverEnd={() => setIsHovered(false)}
        className={`group @container bg-white rounded-xl lg:rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.16)] transition-shadow duration-500 ease-out will-change-transform isolate ${fluid ? "h-full w-full" : "w-54 min-[480px]:w-56 sm:w-58 md:w-64 lg:w-64 shrink-0"}`}
      >
        <div className="relative aspect-square overflow-hidden bg-gray-50 block">
          {/* Image link is an overlay (not a wrapper) so the hover-action buttons are never nested inside an <a>; keyboard users use the title link below. */}
          <HoverPrefetchLink
            href={`/product/${product.slug}`}
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 z-[1]"
          />
          {/* Badges */}
          {product.badges && product.badges.length > 0 && (
            <div className="pointer-events-none absolute top-2 left-2 sm:top-2.5 sm:left-2.5 md:top-3 md:left-3 z-10 flex flex-col gap-1 sm:gap-1.5">
              {product.badges.slice(0, 2).map((badge, idx) => {
                const colorClass = badgeColorClass(badge);

                return (
                  <motion.span
                    key={badge}
                    initial={badgeInitial}
                    animate={badgeAnimate}
                    transition={{
                      duration: 0.4,
                      delay: 0.1 + idx * 0.1,
                      ease: [0.34, 1.56, 0.64, 1],
                    }}
                    className={`${colorClass} text-white font-body font-bold text-[11px] md:text-xs px-2 md:px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm`}
                  >
                    {badge}
                  </motion.span>
                );
              })}
            </div>
          )}

          {/* Out of Stock Overlay */}
          {!product.inStock && (
            <motion.div
              {...outOfStockVariant}
              className="pointer-events-none absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
            >
              <span className="bg-gray-800 text-white font-body text-xs md:text-sm px-2.5 md:px-3 py-0.5 md:py-1 rounded-full uppercase tracking-wide">
                Out of Stock
              </span>
            </motion.div>
          )}

          {/* Product Image */}
          <div className="relative w-full h-full overflow-hidden">
            <Image
              src={product.images?.[0]?.url || "/placeholder-product.svg"}
              alt={product.name}
              fill
              className="object-contain transition-transform duration-700 ease-out group-hover:scale-110 will-change-transform"
              sizes="(max-width: 400px) 260px, (max-width: 640px) 280px, (max-width: 768px) 300px, (max-width: 1280px) 50vw, 33vw"
            />
          </div>

          {/* Hover Actions */}
          <motion.div
            initial={false}
            animate={{
              y: isHovered ? 0 : "100%",
              opacity: isHovered ? 1 : 0,
            }}
            transition={hoverActionsTransition}
            onFocusCapture={() => setIsHovered(true)}
            onBlurCapture={() => setIsHovered(false)}
            className="absolute bottom-0 inset-x-0 z-20 bg-ibd-navy/90 backdrop-blur-sm flex"
          >
            <QuickAddButton product={product} />
            <WishListButton product={product} type="grid" />
          </motion.div>
        </div>

        <div className="p-2.5 sm:p-3 md:p-3.5 lg:p-4 flex flex-col gap-0.5 sm:gap-1 md:gap-1.5 flex-1">
          {/* Categories */}
          <motion.div {...categoryVariant} className="flex items-center gap-1 flex-wrap">
            {product.categories && product.categories.length > 0 ? (
              <>
                <span className="font-body text-[9px] sm:text-[10px] md:text-xs text-ibd-navy uppercase tracking-widest transition-colors duration-300 hover:text-ibd-dark">
                  {product.categories[0].category.name}
                </span>
                {product.categories.length > 1 && (
                  <span className="font-body text-[9px] sm:text-[10px] md:text-xs text-gray-500 uppercase tracking-widest">
                    +{product.categories.length - 1}
                  </span>
                )}
              </>
            ) : (
              <span className="font-body text-[9px] sm:text-[10px] md:text-xs text-gray-400 uppercase tracking-widest">
                Uncategorized
              </span>
            )}
          </motion.div>

          {/* Product Name */}
          <HoverPrefetchLink href={`/product/${product.slug}`}>
            <motion.h3
              {...nameVariant}
              className="font-body font-bold text-sm md:text-base text-ibd-dark leading-snug hover:text-ibd-navy transition-colors duration-300 line-clamp-2 h-10 md:h-12 overflow-hidden"
            >
              {product.name}
            </motion.h3>
          </HoverPrefetchLink>

          {/* Ratings */}
          <motion.div
            {...ratingsVariant}
            className="flex items-center gap-0.5 sm:gap-1 md:gap-1.5 mt-0.5"
          >
            <StarRow
              rating={
                typeof product.averageRating === "number"
                  ? product.averageRating
                  : parseFloat(String(product.averageRating || "0"))
              }
              size="sm"
            />
            <span className="font-body text-xs text-gray-500">({product.totalReviews})</span>
          </motion.div>

          {/* Price and Add to Cart */}
          <motion.div
            {...priceVariant}
            // Container query: a narrow card (2-up on phones, 4-up on small tablets) stacks the price above a
            // full-width button instead of squeezing "Add to Cart" onto three lines.
            className="flex flex-col gap-2 mt-auto pt-1 sm:pt-1.5 md:pt-2 @min-[210px]:flex-row @min-[210px]:items-center @min-[210px]:justify-between"
          >
            <div className="flex flex-col gap-0.5">
              {originalAmount !== null && (
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 md:gap-x-2">
                  <span className="font-body text-xs text-gray-500 line-through whitespace-nowrap">
                    {formatRs(originalAmount)}
                  </span>
                  <motion.span
                    {...discountVariant}
                    className="font-body font-bold text-[11px] md:text-xs text-ibd-clay-dark bg-ibd-clay-soft px-1.5 py-0.5 rounded whitespace-nowrap"
                  >
                    {percentOff}% OFF
                  </motion.span>
                </div>
              )}

              <span className="font-body font-bold text-ibd-navy text-sm md:text-base">
                {from && <span className="font-normal text-xs text-gray-500 mr-1">From</span>}
                {formatRs(displayPrice)}
              </span>

              {endsLabel && (
                <span className="font-body text-xs text-ibd-clay-dark">{endsLabel}</span>
              )}
            </div>
            <div className="w-full [&>button]:min-h-11 [&>button]:w-full @min-[210px]:w-auto @min-[210px]:[&>button]:min-h-0 @min-[210px]:[&>button]:w-auto">
              <AddToCartButton product={product} type="grid" />
            </div>
          </motion.div>
        </div>
      </motion.article>
    );
  },
  (prevProps, nextProps) => {
    // Custom comparison for shallow equality
    return (
      prevProps.product.id === nextProps.product.id &&
      prevProps.product.price === nextProps.product.price &&
      prevProps.product.salePrice === nextProps.product.salePrice &&
      prevProps.product.saleEndsAt === nextProps.product.saleEndsAt &&
      prevProps.product.variantOptions === nextProps.product.variantOptions &&
      prevProps.product.inStock === nextProps.product.inStock &&
      prevProps.product.images === nextProps.product.images &&
      prevProps.index === nextProps.index
    );
  },
);
