"use client";

import { motion } from "motion/react";
import { formatRs } from "@/lib/shipping";
import { cardPriceView } from "@/lib/saleDisplay";
import { useNow } from "@/hooks/useNow";
import Image from "next/image";
// Spec 047: product links prefetch on hover only, not for every card in view.
import HoverPrefetchLink from "@/components/HoverPrefetchLink";
import { AddToCartButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { fadeUp } from "@/lib/animationVariants";
import { StarRow } from "@/components/SVGs";
import { badgeColorClass } from "@/lib/badges";
import { useState, memo } from "react";
import {
  cardHoverVariantList,
  badgeInitial,
  badgeAnimate,
  outOfStockVariant,
  categoryVariant,
  nameVariant,
  ratingsVariant,
  priceVariant,
  discountVariant,
} from "@/lib/productCardAnimations";

export default memo(
  function ProductListCard({ product, index }: { product: Product; index: number }) {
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
        whileHover={cardHoverVariantList}
        onHoverStart={() => setIsHovered(true)}
        onHoverEnd={() => setIsHovered(false)}
        className="group bg-white rounded-2xl overflow-hidden flex shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.16)] transition-shadow duration-500 ease-out will-change-transform"
      >
        <HoverPrefetchLink
          href={`/product/${product.slug}`}
          className="relative w-44 sm:w-56 shrink-0 overflow-hidden bg-gray-50 block"
        >
          {/* Badges */}
          {product.badges && product.badges.length > 0 && (
            <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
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
                    className={`${colorClass} text-white font-body font-bold text-xs px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm`}
                  >
                    {badge}
                  </motion.span>
                );
              })}
            </div>
          )}

          {/* Out of Stock */}
          {!product.inStock && (
            <motion.div
              {...outOfStockVariant}
              className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
            >
              <span className="bg-gray-800 text-white font-body text-xs px-3 py-1 rounded-full">
                Out of Stock
              </span>
            </motion.div>
          )}

          {/* Image */}
          <div className="relative w-full h-full overflow-hidden">
            <Image
              src={product.images?.[0]?.url || "/placeholder-product.svg"}
              alt={product.name}
              fill
              loading={index < 3 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              className="object-contain transition-transform duration-700 ease-out group-hover:scale-110 will-change-transform"
              sizes="224px"
            />
          </div>
        </HoverPrefetchLink>

        <div className="flex flex-col flex-1 p-5 gap-2">
          {/* Categories */}
          <motion.div {...categoryVariant} className="flex items-center gap-1.5 flex-wrap">
            {product.categories && product.categories.length > 0 ? (
              <>
                <span className="font-body text-xs text-ibd-navy uppercase tracking-widest transition-colors duration-300 hover:text-ibd-dark">
                  {product.categories[0].category.name}
                </span>
                {product.categories.length > 1 && (
                  <span className="font-body text-xs text-gray-500 uppercase tracking-widest">
                    +{product.categories.length - 1}
                  </span>
                )}
              </>
            ) : (
              <span className="font-body text-xs text-gray-400 uppercase tracking-widest">
                Uncategorized
              </span>
            )}
          </motion.div>

          {/* Product Name */}
          <HoverPrefetchLink href={`/product/${product.slug}`}>
            <motion.h3
              {...nameVariant}
              className="font-body font-bold text-lg text-ibd-dark hover:text-ibd-navy transition-colors duration-300 line-clamp-2"
            >
              {product.name}
            </motion.h3>
          </HoverPrefetchLink>

          {/* Ratings */}
          <motion.div {...ratingsVariant} className="flex items-center gap-1.5">
            <StarRow
              rating={
                typeof product.averageRating === "number"
                  ? product.averageRating
                  : parseFloat(product.averageRating || "0")
              }
            />
            <span className="font-body text-xs text-gray-500">
              ({product.totalReviews} reviews)
            </span>
          </motion.div>

          {/* Price and Actions */}
          <motion.div {...priceVariant} className="flex items-center justify-between mt-auto pt-2">
            <div className="flex flex-col gap-1">
              {originalAmount !== null && (
                <div className="flex items-center gap-2">
                  <span className="font-body text-sm text-gray-500 line-through">
                    {formatRs(originalAmount)}
                  </span>
                  <motion.span
                    {...discountVariant}
                    className="font-body font-bold text-xs text-ibd-clay-dark bg-ibd-clay-soft px-2 py-0.5 rounded"
                  >
                    {percentOff}% OFF
                  </motion.span>
                </div>
              )}

              <span className="font-body font-bold text-ibd-navy text-xl">
                {from && <span className="font-normal text-xs text-gray-500 mr-1">From</span>}
                {formatRs(displayPrice)}
              </span>

              {endsLabel && (
                <span className="font-body text-xs text-ibd-clay-dark">{endsLabel}</span>
              )}
            </div>
            <div className="flex gap-2">
              <WishListButton product={product} type="list" />
              <AddToCartButton product={product} type="list" />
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
