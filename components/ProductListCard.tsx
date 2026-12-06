"use client";

import { motion } from "motion/react";
import { useCardPriceView } from "@/hooks/useCardPriceView";
// Spec 047: product links prefetch on hover only, not for every card in view.
import HoverPrefetchLink from "@/components/HoverPrefetchLink";
import { AddToCartButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { fadeUp } from "@/lib/animationVariants";
import { memo } from "react";
import { cardHoverVariantList, nameVariant, priceVariant } from "@/lib/productCardAnimations";
import {
  CardBadges,
  CardCategories,
  CardImage,
  CardPrice,
  CardRating,
  OutOfStockOverlay,
} from "@/components/product-card/CardParts";
import { sameCardProduct } from "@/components/product-card/sameCardProduct";

export default memo(function ProductListCard({
  product,
  index,
}: {
  product: Product;
  index: number;
}) {
  // With sizes or colours, the card shows their lowest price (spec 048)
  const priceView = useCardPriceView(product);

  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      layout
      whileHover={cardHoverVariantList}
      className="group bg-white rounded-2xl overflow-hidden flex shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.16)] transition-shadow duration-500 ease-out will-change-transform"
    >
      <HoverPrefetchLink
        href={`/product/${product.slug}`}
        className="relative w-44 sm:w-56 shrink-0 overflow-hidden bg-gray-50 block"
      >
        <CardBadges
          badges={product.badges}
          containerClass="absolute top-3 left-3 z-10 flex flex-col gap-1.5"
          pillClass="text-white font-body font-bold text-xs px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm"
        />

        {!product.inStock && (
          <OutOfStockOverlay
            overlayClass="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
            pillClass="bg-gray-800 text-white font-body text-xs px-3 py-1 rounded-full"
          />
        )}

        <CardImage
          product={product}
          loading={index < 3 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
          sizes="224px"
        />
      </HoverPrefetchLink>

      <div className="flex flex-col flex-1 p-5 gap-2">
        <CardCategories
          categories={product.categories}
          wrapClass="flex items-center gap-1.5 flex-wrap"
          sizeClass="text-xs"
        />

        {/* Product Name */}
        <HoverPrefetchLink href={`/product/${product.slug}`}>
          <motion.h3
            {...nameVariant}
            className="font-body font-bold text-lg text-ibd-dark hover:text-ibd-navy transition-colors duration-300 line-clamp-2"
          >
            {product.name}
          </motion.h3>
        </HoverPrefetchLink>

        <CardRating
          product={product}
          wrapClass="flex items-center gap-1.5"
          reviewsSuffix=" reviews"
        />

        {/* Price and Actions */}
        <motion.div {...priceVariant} className="flex items-center justify-between mt-auto pt-2">
          <CardPrice
            view={priceView}
            columnClass="flex flex-col gap-1"
            wasRowClass="flex items-center gap-2"
            wasClass="font-body text-sm text-gray-500 line-through"
            percentClass="font-body font-bold text-xs text-ibd-clay-dark bg-ibd-clay-soft px-2 py-0.5 rounded"
            priceClass="font-body font-bold text-ibd-navy text-xl"
          />
          <div className="flex gap-2">
            <WishListButton product={product} type="list" />
            <AddToCartButton product={product} type="list" />
          </div>
        </motion.div>
      </div>
    </motion.article>
  );
}, sameCardProduct);
