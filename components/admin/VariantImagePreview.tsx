"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { X, ImageIcon, ZoomIn, ChevronLeft, ChevronRight } from "lucide-react";

interface VariantImage {
  id: string;
  url: string;
  altText?: string;
}

interface VariantImagePreviewProps {
  images: VariantImage[];
  variantName: string;
  maxPreviewImages?: number;
  onImageClick?: (imageId: string) => void;
}

export default function VariantImagePreview({
  images,
  variantName,
  maxPreviewImages = 3,
  onImageClick,
}: VariantImagePreviewProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const visibleImages = images.slice(0, maxPreviewImages);
  const remainingCount = images.length - maxPreviewImages;

  const openLightbox = (index: number) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  const goToNextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const goToPreviousImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!lightboxOpen) return;

    if (e.key === "Escape") {
      closeLightbox();
    } else if (e.key === "ArrowRight") {
      goToNextImage();
    } else if (e.key === "ArrowLeft") {
      goToPreviousImage();
    }
  };

  // Add keyboard listener
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", handleKeyDown);
  }

  if (images.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <ImageIcon className="w-4 h-4" />
        <span>No images</span>
      </div>
    );
  }

  return (
    <>
      {/* Preview Thumbnails */}
      <div className="flex items-center gap-2">
        {visibleImages.map((image, index) => (
          <button
            key={image.id}
            onClick={() => {
              onImageClick?.(image.id);
              openLightbox(index);
            }}
            className="relative w-12 h-12 rounded-md overflow-hidden border border-gray-200 hover:border-ibd-navy transition-colors group"
            aria-label={`View ${image.altText || `image ${index + 1}`}`}
          >
            <Image
              src={image.url}
              alt={image.altText || `${variantName} - Image ${index + 1}`}
              fill
              className="object-cover"
              sizes="48px"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
              <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </button>
        ))}

        {remainingCount > 0 && (
          <button
            onClick={() => openLightbox(maxPreviewImages)}
            className="w-12 h-12 rounded-md border border-gray-200 hover:border-ibd-navy bg-gray-50 hover:bg-gray-100 transition-colors flex items-center justify-center text-xs font-medium text-gray-600"
            aria-label={`View ${remainingCount} more images`}
          >
            +{remainingCount}
          </button>
        )}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeLightbox}
              className="fixed inset-0 bg-black/90 z-[200] backdrop-blur-sm"
            />

            {/* Modal Content */}
            <div className="fixed inset-0 z-[201] flex items-center justify-center p-4">
              {/* Close Button */}
              <button
                onClick={closeLightbox}
                className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Image Counter */}
              <div className="absolute top-4 left-4 px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm font-medium">
                {currentImageIndex + 1} / {images.length}
              </div>

              {/* Previous Button */}
              {images.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    goToPreviousImage();
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {/* Next Button */}
              {images.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    goToNextImage();
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}

              {/* Image Container */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative w-full h-full max-w-5xl max-h-[90vh] flex items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative w-full h-full">
                  <Image
                    src={images[currentImageIndex].url}
                    alt={
                      images[currentImageIndex].altText ||
                      `${variantName} - Image ${currentImageIndex + 1}`
                    }
                    fill
                    className="object-contain"
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    priority
                  />
                </div>

                {/* Image Caption */}
                {images[currentImageIndex].altText && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-lg text-white text-sm max-w-2xl text-center">
                    {images[currentImageIndex].altText}
                  </div>
                )}
              </motion.div>

              {/* Thumbnail Strip */}
              {images.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 max-w-full overflow-x-auto px-4">
                  {images.map((image, index) => (
                    <button
                      key={image.id}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`relative w-16 h-16 rounded-md overflow-hidden border-2 transition-all flex-shrink-0 ${
                        index === currentImageIndex
                          ? "border-white scale-110"
                          : "border-white/30 hover:border-white/60"
                      }`}
                    >
                      <Image
                        src={image.url}
                        alt={image.altText || `Thumbnail ${index + 1}`}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
