"use client";

import { useIsClient } from "@/hooks/useIsClient";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { useState, useEffect, useRef, useCallback } from "react";

import { formatRs } from "@/lib/shipping";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import type { Product, ProductVariant } from "@/types/api";
import { getProductVariants } from "@/app/actions/variants";
import { getVariantImages, type VariantImage } from "@/app/actions/variant-images";
import ColorSwatchSelector from "./ColorSwatchSelector";
import SizeTileSelector from "./SizeTileSelector";
import { useNow } from "@/hooks/useNow";
import { detailPriceView } from "@/lib/saleDisplay";
import { chosenVariantProps, optionRequired } from "@/lib/variantOptions";
import { useVariantSelection } from "@/hooks/useVariantSelection";
import StockIndicator from "./StockIndicator";
import { AddToCartButton } from "../Buttons";

interface QuickViewModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickViewModal({ product, isOpen, onClose }: QuickViewModalProps) {
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const {
    selectedVariant,
    selectedAttributes,
    availableAttributes,
    disabledCombos,
    handleAttributeChange,
  } = useVariantSelection(product.id, variants);
  const [quantity, setQuantity] = useState(1);
  const [currentImage, setCurrentImage] = useState<string>(
    product.images?.[0]?.url || "/placeholder-product.svg",
  );
  const mounted = useIsClient(); // createPortal is client-only

  // Cache of each variant's images (fetched lazily on selection)
  const [variantImagesMap, setVariantImagesMap] = useState<Record<string, VariantImage[]>>({});

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const fetchVariants = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await getProductVariants(product.id);
      if (response.success && response.data) {
        setVariants(response.data.variants || []);
      } else {
        setLoadError(response.message || "Failed to load product options");
      }
    } catch {
      setLoadError("Failed to load product options");
    } finally {
      setLoading(false);
    }
  }, [product.id]);

  // Fetch variants each time the modal opens — list endpoints may not include them
  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- every opening starts clean and loads the options
      setQuantity(1);
      setVariantImagesMap({});
      setCurrentImage(product.images?.[0]?.url || "/placeholder-product.svg");
      fetchVariants();
    }
  }, [isOpen, fetchVariants, product.images]);

  // Escape to close + body scroll lock + focus management
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  // Image synchronization: switch the main image to the selected variant's image
  // (falls back to the product image if the variant has none / fails to load)
  useEffect(() => {
    if (!selectedVariant) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a new choice moves the main photo, which the thumbnails can also set
      setCurrentImage(product.images?.[0]?.url || "/placeholder-product.svg");
      return;
    }

    // Prefer the product image when no variant images exist yet
    const variantImages = variantImagesMap[selectedVariant.id];

    if (variantImages && variantImages.length > 0) {
      const first = variantImages[0];
      if (first?.url) setCurrentImage(first.url);
      return;
    }

    // A variant the backend reports as having no photos is never fetched (spec 047 Phase 10)
    if (selectedVariant.imageCount === 0) {
      setCurrentImage(product.images?.[0]?.url || "/placeholder-product.svg");
      return;
    }

    // Lazy fetch variant images on first selection
    const variantId = selectedVariant.id;
    getVariantImages(variantId)
      .then((response) => {
        const images = response.data ?? [];
        // Cache so we don't re-fetch on every toggle
        setVariantImagesMap((prev) => ({ ...prev, [variantId]: images }));
        if (images.length > 0 && images[0]?.url) {
          setCurrentImage(images[0].url);
        } else {
          setCurrentImage(product.images?.[0]?.url || "/placeholder-product.svg");
        }
      })
      .catch(() => {
        setCurrentImage(product.images?.[0]?.url || "/placeholder-product.svg");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reads the cache only to skip a fetch; listing it would rerun after every fetch
  }, [selectedVariant, product.id, product.images]);

  const currentStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;
  const now = useNow();
  // Spec 054 FE 2: a live sale wins over an old markdown; an ended one is hidden even from a cached answer
  const priceView = detailPriceView(product, selectedVariant, now);
  const currentPrice = priceView.amount;

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.min(Math.max(1, prev + delta), Math.max(currentStock, 1)));
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Dialog wrapper — the portal keeps this outside the product card's
              transformed (motion) ancestor so position:fixed resolves against
              the viewport again */}
          <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={`${product.name} quick view`}
              tabIndex={-1}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl focus:outline-none"
            >
              {/* Close button — inside the relative dialog, so it positions correctly */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center bg-white rounded-full shadow-lg hover:bg-gray-100 transition-colors"
                aria-label="Close quick view"
              >
                <X className="h-6 w-6 text-gray-600" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8 p-4 sm:p-6 md:p-8">
                {/* Left: Product Images */}
                <div className="space-y-3 w-full max-w-md mx-auto md:max-w-none">
                  <div className="relative aspect-square w-full bg-gray-100 rounded-xl overflow-hidden">
                    <Image
                      src={currentImage}
                      alt={product.images?.[0]?.altText || product.name}
                      fill
                      className="object-contain p-2 sm:p-4"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  </div>

                  {product.images && product.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {product.images.map((image) => (
                        <button
                          key={image.id}
                          onClick={() => setCurrentImage(image.url)}
                          aria-label={`Show image: ${image.altText || "product image"}`}
                          className={`relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-colors ${
                            currentImage === image.url
                              ? "border-ibd-navy"
                              : "border-transparent hover:border-gray-300"
                          }`}
                        >
                          <Image
                            src={image.url}
                            alt=""
                            fill
                            className="object-contain"
                            sizes="64px"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Product Details */}
                <div className="flex flex-col gap-4 md:gap-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1 pr-12">
                      {product.name}
                    </h2>
                    {product.categories && product.categories.length > 0 && (
                      <p className="text-sm text-gray-500">
                        {product.categories[0]?.category?.name}
                      </p>
                    )}
                  </div>

                  {/* Price */}
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-2xl sm:text-3xl font-bold text-ibd-navy">
                        {formatRs(currentPrice)}
                      </span>
                      {priceView.was !== null && (priceView.onSale || !selectedVariant) && (
                        <>
                          <span className="text-lg text-gray-400 line-through">
                            {formatRs(priceView.was)}
                          </span>
                          {priceView.onSale && (
                            <span className="font-body font-bold text-sm text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full">
                              {priceView.percentOff}% OFF
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    {priceView.endsLabel && (
                      <p className="mt-1 font-body text-sm font-bold text-ibd-clay-dark">
                        {priceView.endsLabel}
                      </p>
                    )}
                  </div>

                  {/* Stock Indicator */}
                  <StockIndicator stockQuantity={currentStock} />

                  {/* Variant Selectors */}
                  {loading && (
                    <SkeletonRegion label="Loading options" className="space-y-3">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-10 w-full" />
                    </SkeletonRegion>
                  )}

                  {loadError && !loading && (
                    <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 rounded-xl p-3">
                      <p className="text-sm text-red-600">{loadError}</p>
                      <button
                        onClick={fetchVariants}
                        className="text-sm font-bold text-ibd-navy hover:underline"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {!loading && !loadError && availableAttributes.colors.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Color:{" "}
                        <span className="text-ibd-navy">
                          {selectedAttributes.color || "Select"}
                        </span>
                      </label>
                      <ColorSwatchSelector
                        colors={availableAttributes.colors}
                        selectedColor={selectedAttributes.color || ""}
                        onColorSelect={(color) => handleAttributeChange("color", color)}
                        disabled={currentStock === 0}
                        disabledValues={Array.from(disabledCombos.color || [])}
                      />
                    </div>
                  )}

                  {!loading && !loadError && availableAttributes.sizes.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Size:{" "}
                        <span className="text-ibd-navy">{selectedAttributes.size || "Select"}</span>
                      </label>
                      <SizeTileSelector
                        sizes={availableAttributes.sizes}
                        selectedSize={selectedAttributes.size || ""}
                        onSizeSelect={(size) => handleAttributeChange("size", size)}
                        disabled={currentStock === 0}
                        disabledValues={Array.from(disabledCombos.size || [])}
                      />
                    </div>
                  )}

                  {!loading &&
                    !loadError &&
                    Object.entries(availableAttributes).map(([key, values]) => {
                      if (key === "colors" || key === "sizes" || values.length === 0) return null;

                      return (
                        <div key={key}>
                          <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                            {key}:{" "}
                            <span className="text-ibd-navy">
                              {selectedAttributes[key] || "Select"}
                            </span>
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {values.map((value) => {
                              const isDisabledCombination = disabledCombos[key]?.has(value);
                              return (
                                <button
                                  key={value}
                                  onClick={() =>
                                    !isDisabledCombination && handleAttributeChange(key, value)
                                  }
                                  disabled={isDisabledCombination}
                                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                    selectedAttributes[key] === value
                                      ? "bg-ibd-navy text-white"
                                      : isDisabledCombination
                                        ? "bg-gray-100 text-gray-300 opacity-40 cursor-not-allowed"
                                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                  }`}
                                >
                                  {value}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                  {/* Quantity Selector */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleQuantityChange(-1)}
                        disabled={quantity <= 1}
                        className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                        </svg>
                      </button>
                      <span className="text-lg font-semibold w-12 text-center">{quantity}</span>
                      <button
                        onClick={() => handleQuantityChange(1)}
                        disabled={quantity >= currentStock}
                        className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        aria-label="Increase quantity"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-auto pt-4 border-t space-y-3">
                    {/* flex wrapper lets AddToCartButton's flex-1 stretch to full width */}
                    <div className="flex">
                      <AddToCartButton
                        product={product}
                        type="productDetails"
                        quantity={quantity}
                        {...chosenVariantProps(selectedVariant)}
                        onAddSuccess={onClose}
                        optionsLoading={loading}
                        optionRequired={optionRequired(variants, loading, loadError)}
                      />
                    </div>
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={onClose}
                      className="block text-center text-sm font-body font-bold text-ibd-navy hover:underline"
                    >
                      View Full Details →
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
