"use client";

import { useState, memo } from "react";
import { useCardPriceView } from "@/hooks/useCardPriceView";
// Spec 047: product links prefetch on hover only, not for every card in view.
import HoverPrefetchLink from "@/components/HoverPrefetchLink";
import { motion } from "motion/react";
import { fadeUp } from "@/lib/animationVariants";
import { AddToCartButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { cardHoverVariant, nameVariant, priceVariant } from "@/lib/productCardAnimations";
import {
  CardBadges,
  CardCategories,
  CardImage,
  CardPrice,
  CardRating,
  HoverActions,
  OutOfStockOverlay,
} from "@/components/product-card/CardParts";
import { sameCardProduct } from "@/components/product-card/sameCardProduct";

export default memo(function ProductCarouselCard({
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
  const priceView = useCardPriceView(product);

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
        <CardBadges
          badges={product.badges}
          containerClass="pointer-events-none absolute top-2 left-2 sm:top-2.5 sm:left-2.5 md:top-3 md:left-3 z-10 flex flex-col gap-1 sm:gap-1.5"
          pillClass="text-white font-body font-bold text-[11px] md:text-xs px-2 md:px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm"
        />

        {!product.inStock && (
          <OutOfStockOverlay
            overlayClass="pointer-events-none absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
            pillClass="bg-gray-800 text-white font-body text-xs md:text-sm px-2.5 md:px-3 py-0.5 md:py-1 rounded-full uppercase tracking-wide"
          />
        )}

        <CardImage
          product={product}
          sizes="(max-width: 400px) 260px, (max-width: 640px) 280px, (max-width: 768px) 300px, (max-width: 1280px) 50vw, 33vw"
        />

        <HoverActions product={product} hovered={isHovered} onHoverChange={setIsHovered} />
      </div>

      <div className="p-2.5 sm:p-3 md:p-3.5 lg:p-4 flex flex-col gap-0.5 sm:gap-1 md:gap-1.5 flex-1">
        <CardCategories
          categories={product.categories}
          wrapClass="flex items-center gap-1 flex-wrap"
          sizeClass="text-[9px] sm:text-[10px] md:text-xs"
        />

        {/* Product Name */}
        <HoverPrefetchLink href={`/product/${product.slug}`}>
          <motion.h3
            {...nameVariant}
            className="font-body font-bold text-sm md:text-base text-ibd-dark leading-snug hover:text-ibd-navy transition-colors duration-300 line-clamp-2 h-10 md:h-12 overflow-hidden"
          >
            {product.name}
          </motion.h3>
        </HoverPrefetchLink>

        <CardRating
          product={product}
          wrapClass="flex items-center gap-0.5 sm:gap-1 md:gap-1.5 mt-0.5"
          size="sm"
        />

        {/* Price and Add to Cart */}
        <motion.div
          {...priceVariant}
          // Container query: a narrow card (2-up on phones, 4-up on small tablets) stacks the price above a
          // full-width button instead of squeezing "Add to Cart" onto three lines.
          className="flex flex-col gap-2 mt-auto pt-1 sm:pt-1.5 md:pt-2 @min-[210px]:flex-row @min-[210px]:items-center @min-[210px]:justify-between"
        >
          <CardPrice
            view={priceView}
            columnClass="flex flex-col gap-0.5"
            wasRowClass="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 md:gap-x-2"
            wasClass="font-body text-xs text-gray-500 line-through whitespace-nowrap"
            percentClass="font-body font-bold text-[11px] md:text-xs text-ibd-clay-dark bg-ibd-clay-soft px-1.5 py-0.5 rounded whitespace-nowrap"
            priceClass="font-body font-bold text-ibd-navy text-sm md:text-base"
          />
          <div className="w-full [&>button]:min-h-11 [&>button]:w-full @min-[210px]:w-auto @min-[210px]:[&>button]:min-h-0 @min-[210px]:[&>button]:w-auto">
            <AddToCartButton product={product} type="grid" />
          </div>
        </motion.div>
      </div>
    </motion.article>
  );
}, sameCardProduct);
