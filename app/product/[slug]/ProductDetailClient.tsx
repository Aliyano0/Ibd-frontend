"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import type { Product, Review, ProductVariant } from "@/types/api";
import ProductGridCard from "@/components/ProductGridCard"
import {StarRow as Stars} from "@/components/SVGs"
import { AddToCartButton, WishListButton } from "@/components/Buttons";
import { VariantSelector } from "@/components/product/VariantSelector";


interface Props {
  product: Product;
  related: Product[];
}

// ── Quantity stepper ───────────────────────────────────────────
function QuantityStepper({
  value,
  onChange,
  max,
}: {
  value: number;
  onChange: (n: number) => void;
  max?: number;
}) {
  return (
    <div className="inline-flex items-center border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => onChange(Math.max(1, value - 1))}
        className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors text-lg font-bold"
      >
        −
      </button>
      <motion.span
        key={value}
        initial={{ scale: 0.75, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="w-10 text-center font-jaldi font-bold text-ibd-dark text-sm select-none"
      >
        {value}
      </motion.span>
      <button
        onClick={() => onChange(max ? Math.min(max, value + 1) : value + 1)}
        className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors text-lg font-bold"
      >
        +
      </button>
    </div>
  );
}


// ── Review card ────────────────────────────────────────────────
function ReviewCard({ review }: { review: Review }) {
  // Generate avatar placeholder from user initials
  const initials = review.user.fullName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const formattedDate = new Date(review.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="border-b border-gray-100 pb-6 last:border-0 last:pb-0">
      <div className="flex items-start gap-3 mb-3">
        <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 ring-2 ring-gray-100 bg-ibd-navy flex items-center justify-center">
          <span className="font-jaldi font-bold text-xs text-white">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-jaldi font-bold text-sm text-ibd-dark">{review.user.fullName}</span>
            {review.isVerifiedPurchase && (
              <span className="inline-flex items-center gap-1 font-jaldi text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Verified
              </span>
            )}
            <span className="font-jaldi text-xs text-gray-400 ml-auto">{formattedDate}</span>
          </div>
          <Stars rating={review.rating} size="sm" />
        </div>
      </div>
      {review.title && <p className="font-jaldi font-bold text-sm text-ibd-dark mb-1">{review.title}</p>}
      {review.comment && <p className="font-jaldi text-sm text-gray-600 leading-relaxed">{review.comment}</p>}
    </div>
  );
}

// ── Tab panel ─────────────────────────────────────────────────
type Tab = "description" | "details" | "reviews";

// ── Main component ────────────────────────────────────────────
export default function ProductDetailClient({ product, related }: Props) {
  const [activeImage, setActiveImage]   = useState(0);
  const [quantity, setQuantity]         = useState(1);
  const [tab, setTab]                   = useState<Tab>("description");
  const [imageZoomed, setImageZoomed]   = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);

  // Use variant price/stock if a variant is selected, otherwise use product defaults
  const displayPrice = selectedVariant?.price ?? product.price;
  const displayStock = selectedVariant?.stockQuantity ?? product.stockQuantity;
  const displaySKU = selectedVariant?.sku ?? product.sku;

  // Normalize images to always be strings (handle API ProductImage[] type)
  const allImages = product.images?.length
    ? product.images.map(img => img.url)
    : ['/placeholder-product.svg'];

  // Mock rating breakdown (reviews would come from separate API call)
  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: 0,
    pct: 0,
  }));

  return (
    <div className="min-h-screen bg-white">

      {/* ── Breadcrumb ── */}
      <div className="bg-ibd-cream border-b border-gray-100">
        <div className="max-w-300 mx-auto px-6 py-3">
          <nav className="flex items-center gap-2 font-jaldi text-xs text-gray-400">
            <Link href="/" className="hover:text-ibd-navy transition-colors">Home</Link>
            <span>/</span>
            <Link href="/products" className="hover:text-ibd-navy transition-colors">Products</Link>
            <span>/</span>
            {product.categories && product.categories.length > 0 ? (
              <Link
                href={`/products?category=${encodeURIComponent(product.categories[0].category.name)}`}
                className="hover:text-ibd-navy transition-colors"
              >
                {product.categories[0].category.name}
              </Link>
            ) : (
              <span className="text-gray-400">Uncategorized</span>
            )}
            <span>/</span>
            <span className="text-ibd-dark truncate">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* ── Main product section ── */}
      <div className="max-w-300 mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 xl:gap-16">

          {/* ── Image gallery ── */}
          <div className="space-y-3">
            {/* Main image */}
            <div
              className="relative aspect-square rounded-2xl overflow-hidden bg-gray-50 cursor-zoom-in"
              onClick={() => setImageZoomed(true)}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeImage}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" as const }}
                  className="absolute inset-0"
                >
                  <Image
                    src={allImages[activeImage]}
                    alt={product.name}
                    fill
                    priority
                    className="object-contain"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Badges */}
              <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                {product.badges && product.badges.length > 0 && (
                  <>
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
                          className={`${colorClass} text-white font-jaldi font-bold px-3 py-1 rounded-full uppercase tracking-wide shadow-sm ${idx === 0 ? 'text-sm' : 'text-xs'}`}
                        >
                          {badge}
                        </span>
                      );
                    })}
                  </>
                )}
                {!product.inStock && (
                  <span className="bg-gray-800 text-white font-jaldi font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
                    Out of Stock
                  </span>
                )}
              </div>

              {/* Zoom hint */}
              <div className="absolute bottom-3 right-3 bg-white/80 backdrop-blur-sm rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 pointer-events-none">
                <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/>
                </svg>
                <span className="font-jaldi text-xs text-gray-500">Click to zoom</span>
              </div>
            </div>

            {/* Thumbnails */}
            {allImages.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all duration-200 ${
                      activeImage === i ? "border-ibd-navy shadow-md" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <Image src={img} alt={`${product.name} ${i + 1}`} fill className="object-contain" sizes="64px" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Product info ── */}
          <div className="space-y-5">

            {/* Categories + SKU */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {product.categories && product.categories.length > 0 ? (
                  product.categories.map((pc: any, idx: number) => (
                    <Link
                      key={pc.category.id}
                      href={`/products?category=${encodeURIComponent(pc.category.name)}`}
                      className="font-jaldi text-xs uppercase tracking-widest text-ibd-navy font-bold hover:underline"
                    >
                      {pc.category.name}{idx < product.categories.length - 1 && ','}
                    </Link>
                  ))
                ) : (
                  <span className="font-jaldi text-xs uppercase tracking-widest text-gray-400 font-bold">
                    Uncategorized
                  </span>
                )}
              </div>
              <span className="font-jaldi text-xs text-gray-400 whitespace-nowrap">SKU: {displaySKU}</span>
            </div>

            {/* Name */}
            <h1 className="font-jacquesShadow text-ibd-dark text-2xl md:text-3xl uppercase tracking-wide leading-snug">
              {product.name}
            </h1>

            {/* Rating row */}
            <div className="flex items-center gap-3 flex-wrap">
              <Stars rating={typeof product.averageRating === 'number' ? product.averageRating : parseFloat(String(product.averageRating || '0'))} size="md" />
              <span className="font-jaldi font-bold text-sm text-ibd-dark">{typeof product.averageRating === 'number' ? product.averageRating.toFixed(1) : parseFloat(String(product.averageRating || '0')).toFixed(1)}</span>
              <button
                onClick={() => setTab("reviews")}
                className="font-jaldi text-sm text-ibd-navy hover:underline"
              >
                {product.totalReviews} reviews
              </button>
              <span className="w-px h-4 bg-gray-200" />
              <span className={`font-jaldi text-sm font-bold ${displayStock > 0 ? "text-green-600" : "text-red-500"}`}>
                {displayStock > 0
                  ? displayStock <= 10
                    ? `Only ${displayStock} left!`
                    : "In Stock"
                  : "Out of Stock"}
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="font-jacquesShadow text-ibd-navy text-3xl">Rs. {displayPrice}</span>
              {product.originalPrice && parseFloat(String(product.originalPrice)) > parseFloat(String(displayPrice)) && (
                <>
                  <span className="font-jaldi text-gray-400 text-lg line-through">Rs. {product.originalPrice}</span>
                  <span className="font-jaldi font-bold text-sm text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full">
                    {Math.round(((parseFloat(String(product.originalPrice)) - parseFloat(String(displayPrice))) / parseFloat(String(product.originalPrice))) * 100)}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Short description */}
            <p className="font-jaldi text-gray-600 text-sm leading-relaxed border-t border-gray-100 pt-4">
              {product.description.slice(0, 180)}{product.description.length > 180 ? "…" : ""}
            </p>

            {/* Variant Selector */}
            <VariantSelector
              productId={product.id}
              onVariantChange={(variant) => {
                setSelectedVariant(variant);
                // Reset quantity when variant changes
                setQuantity(1);
              }}
              className="border-t border-gray-100 pt-4"
            />

            {/* Quantity + CTA */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                max={displayStock}
              />
              <AddToCartButton
                type="productDetails"
                product={product}
                quantity={quantity}
                variantId={selectedVariant?.id}
                variantPrice={selectedVariant ? Number(selectedVariant.price) : undefined}
                variantStock={selectedVariant?.stockQuantity}
                variantLabel={selectedVariant ? (() => {
                  // Build variant label from attributes
                  try {
                    const attrs = typeof selectedVariant.attributes === 'string'
                      ? JSON.parse(selectedVariant.attributes)
                      : selectedVariant.attributes;
                    if (attrs && typeof attrs === 'object' && Object.keys(attrs).length > 0) {
                      return Object.entries(attrs)
                        .map(([key, value]) => `${key}: ${value}`)
                        .join(', ');
                    }
                  } catch (e) {
                    console.error('Failed to parse variant attributes:', e);
                  }
                  return selectedVariant.name || undefined;
                })() : undefined}
              />
              <WishListButton type="productDetails" product={product} />
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
              {[
                { icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z", label: "Secure Checkout" },
                { icon: "M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4", label: "Easy Returns" },
                { icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4", label: "Free Packaging" },
              ].map(({ icon, label }) => (
                <div key={label} className="flex flex-col items-center text-center gap-1.5 p-3 bg-ibd-cream rounded-xl">
                  <svg className="w-5 h-5 text-ibd-navy" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                  </svg>
                  <span className="font-jaldi text-xs text-gray-500 uppercase tracking-wide leading-tight">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Tabs: Description / Details / Reviews ── */}
        <div className="mt-14 border-t border-gray-100">
          <div className="flex gap-0 border-b border-gray-100 overflow-x-auto">
            {(["description", "details", "reviews"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`relative px-6 py-4 font-jaldi font-bold text-sm uppercase tracking-widest whitespace-nowrap transition-colors duration-200 ${
                  tab === t ? "text-ibd-navy" : "text-gray-400 hover:text-gray-600"
                }`}
              >
                {t === "reviews" ? `Reviews (0)` : t}
                {tab === t && (
                  <motion.div
                    layoutId="tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-ibd-navy rounded-full"
                    transition={{ duration: 0.2 }}
                  />
                )}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" as const }}
              className="py-8"
            >
              {/* Description tab */}
              {tab === "description" && (
                <div className="max-w-2xl">
                  <p className="font-jaldi text-gray-600 text-base leading-relaxed">{product.description}</p>
                </div>
              )}

              {/* Details tab */}
              {tab === "details" && (
                <div className="max-w-lg">
                  <table className="w-full">
                    <tbody>
                      {product.specifications?.map((spec, i) => (
                        <tr key={spec.key} className={i % 2 === 0 ? "bg-ibd-cream" : "bg-white"}>
                          <td className="font-jaldi font-bold text-sm text-ibd-dark px-4 py-3 rounded-l-lg w-1/3">{spec.key}</td>
                          <td className="font-jaldi text-sm text-gray-600 px-4 py-3 rounded-r-lg">{spec.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Reviews tab */}
              {tab === "reviews" && (
                <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-10">
                  {/* Rating summary */}
                  <div className="bg-ibd-cream rounded-2xl p-6 h-fit">
                    <div className="text-center mb-5">
                      <p className="font-jacquesShadow text-ibd-dark text-5xl">{typeof product.averageRating === 'number' ? product.averageRating.toFixed(1) : parseFloat(String(product.averageRating || '0')).toFixed(1)}</p>
                      <Stars rating={typeof product.averageRating === 'number' ? product.averageRating : parseFloat(String(product.averageRating || '0'))} size="lg" />
                      <p className="font-jaldi text-sm text-gray-500 mt-1">{product.totalReviews} total reviews</p>
                    </div>
                    <div className="space-y-2">
                      {ratingBreakdown.map(({ star, count, pct }) => (
                        <div key={star} className="flex items-center gap-2.5">
                          <span className="font-jaldi text-xs text-gray-500 w-4 text-right">{star}</span>
                          <svg className="w-3 h-3 text-amber-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          <div className="flex-1 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" as const }}
                              className="h-full bg-amber-400 rounded-full"
                            />
                          </div>
                          <span className="font-jaldi text-xs text-gray-400 w-6">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Review list */}
                  <div className="space-y-6">
                    <p className="font-jaldi text-gray-500 text-sm">No reviews yet. Be the first to review this product.</p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Related products ── */}
        {related.length > 0 && (
          <div className="mt-14 pt-10 border-t border-gray-100">
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="font-jaldi text-xs uppercase tracking-widest text-ibd-navy font-bold mb-1">You Might Also Like</p>
                <h2 className="font-jacquesShadow text-ibd-dark text-xl uppercase tracking-wide">Related Products</h2>
              </div>
              <Link
                href={`/products?category=${product.categories && product.categories.length > 0 ? encodeURIComponent(product.categories[0].category.name) : ''}`}
                className="font-jaldi text-sm text-ibd-navy hover:underline hidden sm:block"
              >
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.map((product, index) => (
                <ProductGridCard key={product.id} product={product} index={index} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Lightbox ── */}
      <AnimatePresence>
        {imageZoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setImageZoomed(false)}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              transition={{ duration: 0.2, ease: "easeOut" as const }}
              className="relative w-full max-w-2xl aspect-square"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={allImages[activeImage]}
                alt={product.name}
                fill
                className="object-contain"
                sizes="100vw"
              />
            </motion.div>
            <button
              onClick={() => setImageZoomed(false)}
              className="absolute top-5 right-5 text-white/70 hover:text-white transition-colors"
            >
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            {/* Lightbox thumbnails */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
              {allImages.map((img, i) => (
                <button
                  key={i}
                  onClick={(e) => { e.stopPropagation(); setActiveImage(i); }}
                  aria-label={`View image ${i + 1} of ${allImages.length}`}
                  className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    activeImage === i ? "border-white" : "border-white/30 hover:border-white/60"
                  }`}
                >
                  <Image src={img} alt={`Product thumbnail ${i + 1}`} fill className="object-cover" sizes="48px" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      
    </div>
  );
}