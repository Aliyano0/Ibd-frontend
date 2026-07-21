"use client";

import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { AddToCartButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types/api";
import { fadeUp } from "@/lib/animationVariants";
import { StarRow } from "@/components/SVGs";

export default function ProductListCard({ product, index }: { product: Product; index: number }) {
  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      layout
      className="group bg-white rounded-2xl overflow-hidden flex shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_28px_rgba(0,0,0,0.14)] transition-shadow duration-300"
    >
      <Link href={`/product/${product.slug}`} className="relative w-44 sm:w-56 shrink-0 overflow-hidden bg-gray-50 block">
        {product.badges && product.badges.length > 0 && (
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
            {product.badges.slice(0, 2).map((badge, idx) => {
              const badgeColors = {
                SALE: 'bg-red-500',
                HOT: 'bg-orange-500',
                NEW: 'bg-green-500',
                LIMITED: 'bg-purple-500'
              };
              const colorClass = badgeColors[badge as keyof typeof badgeColors] || 'bg-ibd-navy';

              return (
                <span
                  key={badge}
                  className={`${colorClass} text-white font-jaldi font-bold text-[0.65rem] px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm ${idx === 0 ? 'text-[0.7rem]' : 'text-[0.65rem]'}`}
                >
                  {badge}
                </span>
              );
            })}
          </div>
        )}
        {!product.inStock && (
          <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center">
            <span className="bg-gray-800 text-white font-jaldi text-xs px-3 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
        <Image
          src={product.images?.[0]?.url || '/placeholder-product.jpg'}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="224px"
        />
      </Link>
      <div className="flex flex-col flex-1 p-5 gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {product.categories && product.categories.length > 0 ? (
            <>
              {product.categories.slice(0, 2).map((pc: any, idx: number) => (
                <span key={pc.category.id} className="font-jaldi text-[0.7rem] text-ibd-navy uppercase tracking-widest">
                  {pc.category.name}{idx < Math.min(product.categories.length - 1, 1) && ','}
                </span>
              ))}
              {product.categories.length > 2 && (
                <span className="font-jaldi text-[0.7rem] text-gray-500 uppercase tracking-widest">
                  +{product.categories.length - 2}
                </span>
              )}
            </>
          ) : (
            <span className="font-jaldi text-[0.7rem] text-gray-400 uppercase tracking-widest">
              Uncategorized
            </span>
          )}
        </div>
        <Link href={`/product/${product.slug}`}>
          <h3 className="font-jaldi font-bold text-lg text-ibd-dark hover:text-ibd-navy transition-colors duration-200">{product.name}</h3>
        </Link>
        <div className="flex items-center gap-1.5">
          <StarRow rating={typeof product.averageRating === 'number' ? product.averageRating : parseFloat(product.averageRating || '0')} />
          <span className="font-jaldi text-xs text-gray-400">({product.totalReviews} reviews)</span>
        </div>
        <div className="flex items-center justify-between mt-auto pt-2">
          <div className="flex flex-col gap-1">
            {product.originalPrice && parseFloat(String(product.originalPrice)) > parseFloat(String(product.price)) && (
              <div className="flex items-center gap-2">
                <span className="font-jaldi text-sm text-gray-400 line-through">
                  Rs. {product.originalPrice}
                </span>
                <span className="font-jaldi font-bold text-[0.7rem] text-red-600 bg-red-50 px-2 py-0.5 rounded">
                  {Math.round(((parseFloat(String(product.originalPrice)) - parseFloat(String(product.price))) / parseFloat(String(product.originalPrice))) * 100)}% OFF
                </span>
              </div>
            )}
           
            <span className="font-jaldi font-bold text-ibd-navy text-xl">Rs. {product.price}</span>
            
          </div>
          <div className="flex gap-2">
            <WishListButton product={product} type="list" />
            <AddToCartButton product={product} type="list" />
          </div>
        </div>
      </div>
    </motion.article>
  );
}