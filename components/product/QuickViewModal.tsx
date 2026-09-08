"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import type { Product } from "@/types/api";
import { getProductVariants } from "@/app/actions/variants";
import ColorSwatchSelector from "./ColorSwatchSelector";
import SizeTileSelector from "./SizeTileSelector";
import StockIndicator from "./StockIndicator";
import { AddToCartButton } from "../Buttons";
import { X } from "lucide-react";

interface QuickViewModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

interface VariantAttribute {
  [key: string]: string;
}

export default function QuickViewModal({ product, isOpen, onClose }: QuickViewModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [variants, setVariants] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAttributes, setSelectedAttributes] = useState<VariantAttribute>({});
  const [availableAttributes, setAvailableAttributes] = useState<{
    colors: string[];
    sizes: string[];
    [key: string]: string[];
  }>({ colors: [], sizes: [] });
  const [currentImage, setCurrentImage] = useState<string>(product.images?.[0]?.url || '/placeholder-product.svg');

  // Fetch variants if product has them
  useEffect(() => {
    if (isOpen && product.variants && product.variants.length > 0) {
      setLoading(true);
      getProductVariants(product.id).then((response) => {
        if (response.success && response.data) {
          setVariants(response.data.variants);

          // Extract unique attribute values
          const colors = new Set<string>();
          const sizes = new Set<string>();
          const otherAttrs: Record<string, Set<string>> = {};

          response.data.variants.forEach((variant: any) => {
            try {
              const attrs = typeof variant.attributes === 'string'
                ? JSON.parse(variant.attributes)
                : variant.attributes;

              if (attrs.color) colors.add(attrs.color);
              if (attrs.size) sizes.add(attrs.size);

              // Collect other attributes
              Object.entries(attrs).forEach(([key, value]) => {
                if (key !== 'color' && key !== 'size') {
                  if (!otherAttrs[key]) otherAttrs[key] = new Set();
                  otherAttrs[key].add(value as string);
                }
              });
            } catch (error) {
              console.error('Failed to parse variant attributes:', error);
            }
          });

          setAvailableAttributes({
            colors: Array.from(colors),
            sizes: Array.from(sizes),
            ...Object.fromEntries(
              Object.entries(otherAttrs).map(([key, set]) => [key, Array.from(set)])
            ),
          });

          // Smart Defaults: Restore session preferences or select best default
          let selectedVariant = null;

          // Try to restore from session memory
          try {
            const savedPrefs = localStorage.getItem(`variant-prefs-${product.id}`);
            if (savedPrefs) {
              const prefs = JSON.parse(savedPrefs);
              // Find variant matching saved preferences
              const matchingVariant = response.data.variants.find((v: any) => {
                try {
                  const attrs = typeof v.attributes === 'string' ? JSON.parse(v.attributes) : v.attributes;
                  return Object.keys(prefs).every(key => attrs[key] === prefs[key]);
                } catch {
                  return false;
                }
              });

              if (matchingVariant && matchingVariant.stockQuantity > 0) {
                selectedVariant = matchingVariant;
              }
            }
          } catch (error) {
            console.error('Failed to restore variant preferences:', error);
          }

          // If no saved preference or it's out of stock, use smart defaults
          if (!selectedVariant) {
            // Priority: 1) Default + in stock, 2) Any in stock, 3) Default, 4) First variant
            const inStockVariants = response.data.variants.filter((v: any) => v.stockQuantity > 0);
            const defaultVariant = response.data.variants.find((v: any) => v.isDefault);

            if (defaultVariant && defaultVariant.stockQuantity > 0) {
              selectedVariant = defaultVariant;
            } else if (inStockVariants.length > 0) {
              selectedVariant = inStockVariants[0];
            } else if (defaultVariant) {
              selectedVariant = defaultVariant;
            } else {
              selectedVariant = response.data.variants[0];
            }
          }

          if (selectedVariant) {
            setSelectedVariant(selectedVariant);
            try {
              const attrs = typeof selectedVariant.attributes === 'string'
                ? JSON.parse(selectedVariant.attributes)
                : selectedVariant.attributes;
              setSelectedAttributes(attrs);

              // Note: Variant-specific images will be implemented when backend supports it
              // For now, using product's main image
              setCurrentImage(product.images?.[0]?.url || '/placeholder-product.svg');
            } catch (error) {
              console.error('Failed to parse variant attributes:', error);
            }
          }
        }
        setLoading(false);
      });
    } else if (isOpen && (!product.variants || product.variants.length === 0)) {
      // Reset for non-variant products
      setVariants([]);
      setSelectedVariant(null);
      setSelectedAttributes({});
      setAvailableAttributes({ colors: [], sizes: [] });
      setCurrentImage(product.images?.[0]?.url || '/placeholder-product.svg');
    }

    // Reset quantity when modal opens
    if (isOpen) {
      setQuantity(1);
    }
  }, [isOpen, product.id, product.variants]);

  // Find matching variant when attributes change
  useEffect(() => {
    if (variants.length > 0 && Object.keys(selectedAttributes).length > 0) {
      const matchingVariant = variants.find((variant) => {
        try {
          const attrs = typeof variant.attributes === 'string'
            ? JSON.parse(variant.attributes)
            : variant.attributes;

          return Object.keys(selectedAttributes).every(
            (key) => attrs[key] === selectedAttributes[key]
          );
        } catch (error) {
          return false;
        }
      });

      if (matchingVariant) {
        setSelectedVariant(matchingVariant);

        // Note: Image synchronization will be enabled when variant images are supported by backend
        // For now, keeping product's main image
        // Future: Check matchingVariant.images and update currentImage accordingly

        // Session Memory: Save user's variant preferences
        try {
          localStorage.setItem(
            `variant-prefs-${product.id}`,
            JSON.stringify(selectedAttributes)
          );
        } catch (error) {
          console.error('Failed to save variant preferences:', error);
        }
      }
    }
  }, [selectedAttributes, variants, product.id, product.images]);

  const handleAttributeChange = (key: string, value: string) => {
    setSelectedAttributes((prev) => ({ ...prev, [key]: value }));
  };

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, prev + delta));
  };

  const currentStock = selectedVariant
    ? selectedVariant.stockQuantity
    : (product.inStock ? 999 : 0);

  const currentPrice = selectedVariant ? selectedVariant.price : product.price;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 z-[100] backdrop-blur-sm"
          />

          {/* Modal */}
          <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center bg-white rounded-full shadow-lg hover:bg-gray-100 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-6 h-6 text-gray-600" />
              </button>

              <div className="grid md:grid-cols-2 gap-8 p-6 md:p-8">
                {/* Left: Product Image */}
                <div className="relative aspect-square bg-gray-100 rounded-xl overflow-hidden">
                  <Image
                    src={currentImage}
                    alt={product.images?.[0]?.altText || product.name}
                    fill
                    className="object-cover transition-opacity duration-300"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </div>

                {/* Right: Product Details */}
                <div className="flex flex-col gap-6">
                  {/* Product Name */}
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                      {product.name}
                    </h2>
                    {product.categories && product.categories.length > 0 && (
                      <p className="text-sm text-gray-500">
                        {product.categories[0].category.name}
                      </p>
                    )}
                  </div>

                  {/* Price */}
                  <div className="text-3xl font-bold text-ibd-navy">
                    Rs. {currentPrice.toFixed(2)}
                  </div>

                  {/* Stock Indicator */}
                  <StockIndicator stockQuantity={currentStock} />

                  {/* Variant Selectors */}
                  {loading && (
                    <div className="text-sm text-gray-500">Loading variants...</div>
                  )}

                  {!loading && product.variants && product.variants.length > 0 && (
                    <>
                      {/* Color Selector */}
                      {availableAttributes.colors.length > 0 && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Color: <span className="text-ibd-navy">{selectedAttributes.color || 'Select'}</span>
                          </label>
                          <ColorSwatchSelector
                            colors={availableAttributes.colors}
                            selectedColor={selectedAttributes.color || ''}
                            onColorSelect={(color) => handleAttributeChange('color', color)}
                            disabled={currentStock === 0}
                          />
                        </div>
                      )}

                      {/* Size Selector */}
                      {availableAttributes.sizes.length > 0 && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Size: <span className="text-ibd-navy">{selectedAttributes.size || 'Select'}</span>
                          </label>
                          <SizeTileSelector
                            sizes={availableAttributes.sizes}
                            selectedSize={selectedAttributes.size || ''}
                            onSizeSelect={(size) => handleAttributeChange('size', size)}
                            disabled={currentStock === 0}
                          />
                        </div>
                      )}

                      {/* Other Attributes */}
                      {Object.entries(availableAttributes).map(([key, values]) => {
                        if (key === 'colors' || key === 'sizes' || values.length === 0) return null;

                        return (
                          <div key={key}>
                            <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                              {key}: <span className="text-ibd-navy">{selectedAttributes[key] || 'Select'}</span>
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {values.map((value) => (
                                <button
                                  key={value}
                                  onClick={() => handleAttributeChange(key, value)}
                                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                    selectedAttributes[key] === value
                                      ? 'bg-ibd-navy text-white'
                                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                  }`}
                                >
                                  {value}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}

                  {/* Quantity Selector */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleQuantityChange(-1)}
                        disabled={quantity <= 1}
                        className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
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
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Add to Cart Button */}
                  <div className="mt-auto pt-4 border-t">
                    <AddToCartButton
                      product={product}
                      type="productDetails"
                      quantity={quantity}
                      variantId={selectedVariant?.id}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
