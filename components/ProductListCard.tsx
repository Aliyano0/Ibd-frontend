"use client";

import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { AddToCartButton, WishListButton } from "@/components/Buttons";
import type { Product } from "@/types";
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
      <Link href={`/product/${product.id}`} className="relative w-44 sm:w-56 shrink-0 overflow-hidden bg-gray-50 block">
        {product.badge && (
          <span className="absolute top-3 left-3 z-10 bg-ibd-navy text-white font-jaldi font-bold text-[0.65rem] px-2.5 py-0.5 rounded-full uppercase tracking-wide">
            {product.badge}
          </span>
        )}
        {!product.inStock && (
          <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center">
            <span className="bg-gray-800 text-white font-jaldi text-xs px-3 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
        <Image
          src={product.images?.[0] || product.image || '/placeholder-product.jpg'}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="224px"
        />
      </Link>
      <div className="flex flex-col flex-1 p-5 gap-2">
        <span className="font-jaldi text-[0.7rem] text-ibd-navy uppercase tracking-widest">
          {product.category || 'Uncategorized'}
        </span>
        <Link href={`/product/${product.id}`}>
          <h3 className="font-jaldi font-bold text-lg text-ibd-dark hover:text-ibd-navy transition-colors duration-200">{product.name}</h3>
        </Link>
        <div className="flex items-center gap-1.5">
          <StarRow rating={product.rating} />
          <span className="font-jaldi text-xs text-gray-400">({product.reviewCount} reviews)</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-1">
          {product.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="font-jaldi text-[0.65rem] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
              #{tag}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between mt-auto pt-2">
          <div className="flex flex-col gap-1">
            {product.originalPrice && parseFloat(product.originalPrice) > product.priceValue && (
              <div className="flex items-center gap-2">
                <span className="font-jaldi text-sm text-gray-400 line-through">
                  Rs. {product.originalPrice}
                </span>
                <span className="font-jaldi font-bold text-[0.7rem] text-red-600 bg-red-50 px-2 py-0.5 rounded">
                  {Math.round(((parseFloat(product.originalPrice) - product.priceValue) / parseFloat(product.originalPrice)) * 100)}% OFF
                </span>
              </div>
            )}
            <span className="font-jaldi font-bold text-ibd-navy text-xl">Rs. {product.priceValue}</span>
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