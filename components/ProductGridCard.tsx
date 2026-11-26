"use client";

import { motion } from "motion/react";
import { formatRs } from "@/lib/shipping";
import Image from "next/image";
// Spec 047: product links prefetch on hover only, not for every card in view.
import HoverPrefetchLink from "@/components/HoverPrefetchLink";
import { fadeUp } from "@/lib/animationVariants";
import { AddToCartButton, QuickAddButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { StarRow } from "@/components/SVGs";
import { badgeColorClass } from "@/lib/badges";
import { useState, memo } from "react";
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
  function ProductGridCard({ product, index }: { product: Product; index: number }) {
    const [isHovered, setIsHovered] = useState(false);

    // Use default variant pricing if available, otherwise use base product pricing
    const defaultVariant = product.variants?.find((v) => v.isDefault);
    const displayPrice = defaultVariant
      ? typeof defaultVariant.price === "number"
        ? defaultVariant.price
        : parseFloat(String(defaultVariant.price))
      : typeof product.price === "number"
        ? product.price
        : parseFloat(String(product.price));

    const displayOriginalPrice = defaultVariant?.originalPrice
      ? typeof defaultVariant.originalPrice === "number"
        ? defaultVariant.originalPrice
        : parseFloat(String(defaultVariant.originalPrice))
      : product.originalPrice
        ? typeof product.originalPrice === "number"
          ? product.originalPrice
          : parseFloat(String(product.originalPrice))
        : null;

    const hasDiscount = displayOriginalPrice && displayOriginalPrice > displayPrice;

    return (
      <motion.article
        variants={fadeUp}
        custom={index}
        layout
        whileHover={cardHoverVariant}
        onHoverStart={() => setIsHovered(true)}
        onHoverEnd={() => setIsHovered(false)}
        // Phones (two columns) use the same compact layout as the homepage cards: square photo, two-line title and a full-width
        // Add to Cart row at the bottom. From `sm` up the roomier card below is unchanged.
        className="group h-full bg-white rounded-xl sm:rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.16)] transition-shadow duration-500 ease-out will-change-transform"
      >
        <div className="relative aspect-square sm:aspect-4/3 overflow-hidden bg-gray-50 block">
          {/* Image link is an overlay (not a wrapper) so the hover-action buttons are never nested inside an <a>; keyboard users use the title link below. */}
          <HoverPrefetchLink
            href={`/product/${product.slug}`}
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 z-[1]"
          />
          {/* Badges */}
          {product.badges && product.badges.length > 0 && (
            <div className="pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex flex-col gap-1 sm:gap-1.5">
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
                    className={`${colorClass} text-white font-body font-bold text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm`}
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
              <span className="bg-gray-800 text-white font-body text-xs px-3 py-1 rounded-full uppercase tracking-wide">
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
              // First row is above the fold on /products: eager + high priority stops it being flagged as a lazy LCP image.
              loading={index < 4 ? "eager" : "lazy"}
              fetchPriority={index < 2 ? "high" : "auto"}
              className="object-contain transition-transform duration-700 ease-out group-hover:scale-110 will-change-transform"
              sizes="(max-width: 640px) 50vw, (max-width: 1280px) 50vw, 33vw"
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

        <div className="p-2.5 sm:p-4 flex flex-col gap-0.5 sm:gap-1.5 flex-1">
          {/* Categories */}
          <motion.div {...categoryVariant} className="flex items-center gap-1.5 flex-wrap">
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
              className="font-body font-bold text-sm sm:text-base text-ibd-dark leading-snug hover:text-ibd-navy transition-colors duration-300 line-clamp-2 h-10 sm:h-auto"
            >
              {product.name}
            </motion.h3>
          </HoverPrefetchLink>

          {/* Ratings */}
          <motion.div {...ratingsVariant} className="flex items-center gap-1.5 mt-0.5">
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
            className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mt-auto pt-1 sm:pt-2"
          >
            <div className="flex flex-col gap-0.5">
              {hasDiscount && (
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 sm:gap-2">
                  <span className="font-body text-xs text-gray-500 line-through whitespace-nowrap">
                    {formatRs(displayOriginalPrice)}
                  </span>
                  <motion.span
                    {...discountVariant}
                    className="font-body font-bold text-xs text-ibd-clay-dark bg-ibd-clay-soft px-1.5 py-0.5 rounded"
                  >
                    {Math.round(
                      ((displayOriginalPrice! - displayPrice) / displayOriginalPrice!) * 100,
                    )}
                    % OFF
                  </motion.span>
                </div>
              )}

              <span className="font-body font-bold text-ibd-navy text-sm sm:text-base">
                {formatRs(displayPrice)}
              </span>
            </div>
            <div className="w-full sm:w-auto [&>button]:min-h-11 [&>button]:w-full sm:[&>button]:min-h-0 sm:[&>button]:w-auto">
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
      prevProps.product.inStock === nextProps.product.inStock &&
      prevProps.product.images === nextProps.product.images &&
      prevProps.index === nextProps.index
    );
  },
);
