"use client";

import { motion } from "motion/react";
import { useCardPriceView } from "@/hooks/useCardPriceView";
// Spec 047: product links prefetch on hover only, not for every card in view.
import HoverPrefetchLink from "@/components/HoverPrefetchLink";
import { fadeUp } from "@/lib/animationVariants";
import { AddToCartButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { useState, memo } from "react";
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

export default memo(function ProductGridCard({
  product,
  index,
}: {
  product: Product;
  index: number;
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
        <CardBadges
          badges={product.badges}
          containerClass="pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex flex-col gap-1 sm:gap-1.5"
          pillClass="text-white font-body font-bold text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm"
        />

        {!product.inStock && (
          <OutOfStockOverlay
            overlayClass="pointer-events-none absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
            pillClass="bg-gray-800 text-white font-body text-xs px-3 py-1 rounded-full uppercase tracking-wide"
          />
        )}

        <CardImage
          product={product}
          // First row is above the fold on /products: eager + high priority stops it being flagged as a lazy LCP image.
          loading={index < 4 ? "eager" : "lazy"}
          fetchPriority={index < 2 ? "high" : "auto"}
          sizes="(max-width: 640px) 50vw, (max-width: 1280px) 50vw, 33vw"
        />

        <HoverActions product={product} hovered={isHovered} onHoverChange={setIsHovered} />
      </div>

      <div className="p-2.5 sm:p-4 flex flex-col gap-0.5 sm:gap-1.5 flex-1">
        <CardCategories
          categories={product.categories}
          wrapClass="flex items-center gap-1.5 flex-wrap"
          sizeClass="text-[9px] sm:text-[10px] md:text-xs"
        />

        {/* Product Name */}
        <HoverPrefetchLink href={`/product/${product.slug}`}>
          <motion.h3
            {...nameVariant}
            className="font-body font-bold text-sm sm:text-base text-ibd-dark leading-snug hover:text-ibd-navy transition-colors duration-300 line-clamp-2 h-10 sm:h-auto"
          >
            {product.name}
          </motion.h3>
        </HoverPrefetchLink>

        <CardRating product={product} wrapClass="flex items-center gap-1.5 mt-0.5" size="sm" />

        {/* Price and Add to Cart */}
        <motion.div
          {...priceVariant}
          className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mt-auto pt-1 sm:pt-2"
        >
          <CardPrice
            view={priceView}
            columnClass="flex flex-col gap-0.5"
            wasRowClass="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 sm:gap-2"
            wasClass="font-body text-xs text-gray-500 line-through whitespace-nowrap"
            percentClass="font-body font-bold text-xs text-ibd-clay-dark bg-ibd-clay-soft px-1.5 py-0.5 rounded"
            priceClass="font-body font-bold text-ibd-navy text-sm sm:text-base"
          />
          <div className="w-full sm:w-auto [&>button]:min-h-11 [&>button]:w-full sm:[&>button]:min-h-0 sm:[&>button]:w-auto">
            <AddToCartButton product={product} type="grid" />
          </div>
        </motion.div>
      </div>
    </motion.article>
  );
}, sameCardProduct);
