"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { AddToCartButton, QuickAddButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { StarRow } from "@/components/SVGs";
import { useState } from "react";

export default function ProductCarouselCard({ product, index }: { product: Product; index: number }) {
  const [isHovered, setIsHovered] = useState(false);

  // Smooth spring animations for hover effects
  const scale = useSpring(1, { stiffness: 300, damping: 20 });
  const y = useSpring(0, { stiffness: 300, damping: 20 });

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: index * 0.05,
        ease: [0.25, 0.46, 0.45, 0.94] // Smooth easeOutQuad
      }}
      whileHover={{
        y: -8,
        transition: { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] } // Spring-like easeOutBack
      }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="group bg-white rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.16)] transition-shadow duration-500 ease-out w-full h-full will-change-transform"
    >
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-4/3 overflow-hidden bg-gray-50 block"
      >
        {/* Badges */}
        {product.badges && product.badges.length > 0 && (
          <div className="absolute top-2 left-2 md:top-3 md:left-3 z-10 flex flex-col gap-1">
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
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: 0.2 + idx * 0.1,
                    ease: [0.34, 1.56, 0.64, 1]
                  }}
                  className={`${colorClass} text-white font-jaldi font-bold text-[0.55rem] md:text-[0.65rem] px-1.5 md:px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm`}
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
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
          >
            <span className="bg-gray-800 text-white font-jaldi text-[0.6rem] md:text-xs px-2 md:px-3 py-1 rounded-full uppercase tracking-wide">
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
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 33vw, 25vw"
          />
        </div>

        {/* Desktop/Tablet hover buttons */}
        <motion.div
          initial={false}
          animate={{
            y: isHovered ? 0 : '100%',
            opacity: isHovered ? 1 : 0
          }}
          transition={{
            duration: 0.4,
            ease: [0.25, 0.46, 0.45, 0.94]
          }}
          className="hidden md:flex absolute bottom-0 inset-x-0 bg-ibd-navy/90 backdrop-blur-sm"
        >
          <QuickAddButton product={product} />
          <WishListButton product={product} type="grid" />
        </motion.div>
      </Link>

      {/* Content - smaller on mobile */}
      <div className="p-2 md:p-4 flex flex-col gap-1 md:gap-1.5 flex-1">
        {/* Categories */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="flex items-center gap-1 flex-wrap"
        >
          {product.categories && product.categories.length > 0 ? (
            <>
              {product.categories.slice(0, 2).map((pc: any, idx: number) => (
                <span key={pc.category.id} className="font-jaldi text-[0.45rem] md:text-[0.65rem] text-ibd-navy uppercase tracking-widest transition-colors duration-300 hover:text-ibd-dark">
                  {pc.category.name}{idx < Math.min(product.categories.length - 1, 1) && ','}
                </span>
              ))}
              {product.categories.length > 2 && (
                <span className="font-jaldi text-[0.45rem] md:text-[0.65rem] text-gray-500 uppercase tracking-widest">
                  +{product.categories.length - 2}
                </span>
              )}
            </>
          ) : (
            <span className="font-jaldi text-[0.45rem] md:text-[0.65rem] text-gray-400 uppercase tracking-widest">
              Uncategorized
            </span>
          )}
        </motion.div>

        {/* Product Name */}
        <Link href={`/product/${product.slug}`}>
          <motion.h3
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.15 }}
            className="font-jaldi font-bold text-[0.75rem] md:text-[0.95rem] text-ibd-dark leading-snug hover:text-ibd-navy transition-colors duration-300 line-clamp-2"
          >
            {product.name}
          </motion.h3>
        </Link>

        {/* Ratings */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="flex items-center gap-1 md:gap-1.5 mt-0.5"
        >
          <StarRow rating={typeof product.averageRating === 'number' ? product.averageRating : parseFloat(String(product.averageRating || '0'))} size="sm" />
          <span className="font-jaldi text-[0.6rem] md:text-xs text-gray-400">({product.totalReviews})</span>
        </motion.div>

        {/* Price and Add to Cart */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.25 }}
          className="flex items-end justify-between mt-auto pt-1 md:pt-2"
        >
          <div className="flex flex-col gap-0.5">
            {product.originalPrice && parseFloat(String(product.originalPrice)) > parseFloat(String(product.price)) && (
              <div className="flex items-center gap-1 md:gap-2">
                <span className="font-jaldi text-[0.6rem] md:text-xs text-gray-400 line-through">
                  Rs. {product.originalPrice}
                </span>
                <motion.span
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: 0.4,
                    delay: 0.3,
                    ease: [0.34, 1.56, 0.64, 1]
                  }}
                  className="font-jaldi font-bold text-[0.55rem] md:text-[0.65rem] text-red-600 bg-red-50 px-1 md:px-1.5 py-0.5 rounded"
                >
                  {Math.round(((parseFloat(String(product.originalPrice)) - parseFloat(String(product.price))) / parseFloat(String(product.originalPrice))) * 100)}% OFF
                </motion.span>
              </div>
            )}
            <span className="font-jaldi font-bold text-ibd-navy text-sm md:text-base">Rs. {product.price}</span>
          </div>
          <AddToCartButton product={product} type="grid" />
        </motion.div>
      </div>
    </motion.article>
  );
}
