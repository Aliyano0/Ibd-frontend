"use client";

import { useState, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { fadeUp } from "@/lib/animationVariants";
import { AddToCartButton, QuickAddButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { StarRow } from "@/components/SVGs";

// Animation variants hoisted to module level to prevent recreation on every render
const cardHoverVariant = {
  y: -8,
  transition: {
    duration: 0.3,
    ease: [0.34, 1.56, 0.64, 1]
  }
};

const badgeInitial = { opacity: 0, x: -10 };
const badgeAnimate = { opacity: 1, x: 0 };

const outOfStockVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3 }
};

const hoverActionsTransition = {
  duration: 0.4,
  ease: [0.25, 0.46, 0.45, 0.94]
};

const categoryVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.05 }
};

const nameVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.1 }
};

const ratingsVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.15 }
};

const priceVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.2 }
};

const discountVariant = {
  initial: { scale: 0.8, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: {
    duration: 0.4,
    delay: 0.25,
    ease: [0.34, 1.56, 0.64, 1]
  }
};

export default memo(function ProductCarouselCard({ product, index }: { product: Product; index: number }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      layout
      whileHover={cardHoverVariant}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="group bg-white rounded-xl lg:rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.16)] transition-shadow duration-500 ease-out will-change-transform w-65 min-[400px]:w-70 sm:w-75 md:w-full isolate"
    >
      <Link href={`/product/${product.slug}`} className="relative aspect-4/3 overflow-hidden bg-gray-50 block">
        {/* Badges */}
        {product.badges && product.badges.length > 0 && (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 md:top-3 md:left-3 z-10 flex flex-col gap-1 sm:gap-1.5">
            {product.badges.slice(0, 2).map((badge, idx) => {
              const badgeColors = {
                SALE: 'bg-red-500',
                HOT: 'bg-orange-500',
                NEW: 'bg-green-500',
                LIMITED: 'bg-purple-500'
              };
              const colorClass = badgeColors[badge as keyof typeof badgeColors] || 'bg-ibd-navy';

              return (
                <motion.span
                  key={badge}
                  initial={badgeInitial}
                  animate={badgeAnimate}
                  transition={{
                    duration: 0.4,
                    delay: 0.1 + idx * 0.1,
                    ease: [0.34, 1.56, 0.64, 1]
                  }}
                  className={`${colorClass} text-white font-jaldi font-bold text-[9px] sm:text-[10px] md:text-xs px-1.5 sm:px-2 md:px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm`}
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
            className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
          >
            <span className="bg-gray-800 text-white font-jaldi text-[10px] sm:text-xs md:text-sm px-2 sm:px-2.5 md:px-3 py-0.5 sm:py-0.5 md:py-1 rounded-full uppercase tracking-wide">
              Out of Stock
            </span>
          </motion.div>
        )}

        {/* Product Image */}
        <div className="relative w-full h-full overflow-hidden">
          <Image
            src={product.images?.[0]?.url || '/placeholder-product.jpg'}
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
            y: isHovered ? 0 : '100%',
            opacity: isHovered ? 1 : 0
          }}
          transition={hoverActionsTransition}
          className="absolute bottom-0 inset-x-0 bg-ibd-navy/90 backdrop-blur-sm flex"
        >
          <QuickAddButton product={product} />
          <WishListButton product={product} type="grid" />
        </motion.div>
      </Link>

      <div className="p-2.5 sm:p-3 md:p-3.5 lg:p-4 flex flex-col gap-0.5 sm:gap-1 md:gap-1.5 flex-1">
        {/* Categories */}
        <motion.div
          {...categoryVariant}
          className="flex items-center gap-1 flex-wrap"
        >
          {product.categories && product.categories.length > 0 ? (
            <>
              <span className="font-jaldi text-[9px] sm:text-[10px] md:text-xs text-ibd-navy uppercase tracking-widest transition-colors duration-300 hover:text-ibd-dark">
                {product.categories[0].category.name}
              </span>
              {product.categories.length > 1 && (
                <span className="font-jaldi text-[9px] sm:text-[10px] md:text-xs text-gray-500 uppercase tracking-widest">
                  +{product.categories.length - 1}
                </span>
              )}
            </>
          ) : (
            <span className="font-jaldi text-[9px] sm:text-[10px] md:text-xs text-gray-400 uppercase tracking-widest">
              Uncategorized
            </span>
          )}
        </motion.div>

        {/* Product Name */}
        <Link href={`/product/${product.slug}`}>
          <motion.h3
            {...nameVariant}
            className="font-jaldi font-bold text-xs sm:text-sm md:text-base text-ibd-dark leading-snug hover:text-ibd-navy transition-colors duration-300 line-clamp-2"
          >
            {product.name}
          </motion.h3>
        </Link>

        {/* Ratings */}
        <motion.div
          {...ratingsVariant}
          className="flex items-center gap-0.5 sm:gap-1 md:gap-1.5 mt-0.5"
        >
          <StarRow rating={typeof product.averageRating === 'number' ? product.averageRating : parseFloat(String(product.averageRating || '0'))} size="sm" />
          <span className="font-jaldi text-[9px] sm:text-[10px] md:text-xs text-gray-400">({product.totalReviews})</span>
        </motion.div>

        {/* Price and Add to Cart */}
        <motion.div
          {...priceVariant}
          className="flex items-center justify-between mt-auto pt-1 sm:pt-1.5 md:pt-2"
        >
          <div className="flex flex-col gap-0.5">
            {product.originalPrice && parseFloat(String(product.originalPrice)) > parseFloat(String(product.price)) && (
              <div className="flex items-center gap-0.5 sm:gap-1 md:gap-2">
                <span className="font-jaldi text-[9px] sm:text-[10px] md:text-xs text-gray-400 line-through">
                  Rs. {product.originalPrice}
                </span>
                <motion.span
                  {...discountVariant}
                  className="font-jaldi font-bold text-[8px] sm:text-[9px] md:text-xs text-red-600 bg-red-50 px-1 sm:px-1.5 py-0.5 rounded"
                >
                  {Math.round(((parseFloat(String(product.originalPrice)) - parseFloat(String(product.price))) / parseFloat(String(product.originalPrice))) * 100)}% OFF
                </motion.span>
              </div>
            )}

            <span className="font-jaldi font-bold text-ibd-navy text-xs sm:text-sm md:text-base">Rs. {product.price}</span>

          </div>
          <AddToCartButton product={product} type="grid" />
        </motion.div>
      </div>
    </motion.article>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for shallow equality
  return (
    prevProps.product.id === nextProps.product.id &&
    prevProps.product.price === nextProps.product.price &&
    prevProps.product.inStock === nextProps.product.inStock &&
    prevProps.product.images === nextProps.product.images &&
    prevProps.index === nextProps.index
  );
});
