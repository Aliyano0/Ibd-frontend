"use client";

import { useState } from "react";
import Image from "next/image";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { X, GripVertical, Star, Loader2 } from "lucide-react";

interface ImageItem {
  id: string;
  url: string;
  altText?: string;
  isPrimary?: boolean;
}

interface SortableImageItemProps {
  id: string;
  image: ImageItem;
  isDeleting: boolean;
  onDelete: (imageId: string) => void;
  onSetPrimary?: (imageId: string) => void;
  showPrimaryBadge: boolean;
}

export function SortableImageItem({
  id,
  image,
  isDeleting,
  onDelete,
  onSetPrimary,
  showPrimaryBadge,
}: SortableImageItemProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      <div
        className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
          isDragging ? "border-ibd-navy shadow-lg" : "border-gray-200 hover:border-gray-300"
        } ${imageError ? "bg-gray-100" : "bg-white"}`}
      >
        {/* Drag Handle */}
        <button
          type="button"
          className="absolute top-2 left-2 z-10 p-1.5 bg-white/90 backdrop-blur-sm rounded-md shadow-sm cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity touch-none"
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder"
        >
          <GripVertical className="w-4 h-4 text-gray-600" />
        </button>

        {/* Primary Badge */}
        {showPrimaryBadge && image.isPrimary && (
          <div className="absolute top-2 right-2 z-10 px-2 py-1 bg-yellow-400 text-yellow-900 text-xs font-semibold rounded-md shadow-sm flex items-center gap-1">
            <Star className="w-3 h-3 fill-current" />
            Primary
          </div>
        )}

        {/* Delete Button */}
        <button
          onClick={() => onDelete(image.id)}
          disabled={isDeleting}
          className="absolute top-2 right-2 z-10 p-1.5 bg-red-500 text-white rounded-md shadow-sm opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity hover:bg-red-600 disabled:opacity-50"
          aria-label="Delete image"
          style={{ top: showPrimaryBadge && image.isPrimary ? "2.75rem" : "0.5rem" }}
        >
          {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
        </button>

        {/* Set as Primary Button */}
        {showPrimaryBadge && !image.isPrimary && onSetPrimary && (
          <button
            onClick={() => onSetPrimary(image.id)}
            className="absolute bottom-2 right-2 z-10 px-2 py-1 bg-white/90 backdrop-blur-sm text-gray-700 text-xs font-medium rounded-md shadow-sm opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity hover:bg-white"
            aria-label="Set as primary image"
          >
            <Star className="w-3 h-3 inline mr-1" />
            Set Primary
          </button>
        )}

        {/* Image */}
        {!imageError ? (
          <>
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
              </div>
            )}
            <Image
              src={image.url}
              alt={image.altText || "Product image"}
              fill
              className={`object-cover transition-opacity duration-300 ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
              sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
              onLoad={() => setImageLoaded(true)}
              onError={() => {
                setImageError(true);
                setImageLoaded(true);
              }}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
            <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <p className="text-xs">Failed to load</p>
          </div>
        )}

        {/* Deleting Overlay */}
        {isDeleting && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          </div>
        )}
      </div>

      {/* Alt Text */}
      {image.altText && (
        <p className="text-xs text-gray-500 mt-1 truncate px-1" title={image.altText}>
          {image.altText}
        </p>
      )}
    </div>
  );
}
