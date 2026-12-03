"use client";

import { thrownFields } from "@/lib/errors";
import { useState, useRef } from "react";
import Image from "next/image";
import {
  uploadVariantImages,
  deleteVariantImage,
  type VariantImage,
} from "@/app/actions/variant-images";

interface VariantImageUploadProps {
  variantId: string;
  images: VariantImage[];
  /** The pictures have been asked for and have not arrived */
  loading?: boolean;
  onImagesChange: () => void;
}

export function VariantImageUpload({
  variantId,
  images,
  loading = false,
  onImagesChange,
}: VariantImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append("images", file);
      });

      const response = await uploadVariantImages(variantId, formData);

      if (response.success) {
        onImagesChange();
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      } else {
        setError(response.message || "Failed to upload images");
      }
    } catch (err) {
      setError(thrownFields(err).message || "An error occurred");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (imageId: string) => {
    if (!confirm("Delete this image?")) return;

    try {
      const response = await deleteVariantImage(imageId);

      if (response.success) {
        onImagesChange();
      } else {
        setError(response.message || "Failed to delete image");
      }
    } catch (err) {
      setError(thrownFields(err).message || "An error occurred");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block font-body font-bold text-sm text-gray-700">Variant Images</label>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="text-xs font-body font-bold text-ibd-navy hover:text-ibd-dark disabled:opacity-50"
        >
          {uploading ? "Uploading..." : "+ Add Images"}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-2 text-red-600 font-body text-xs">
          {error}
        </div>
      )}

      {loading && images.length === 0 ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-200 rounded-lg p-6 font-body text-xs text-gray-400"
        >
          <span className="size-3 animate-spin rounded-full border-2 border-gray-300 border-t-ibd-navy" />
          Loading images…
        </div>
      ) : images.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center">
          <p className="font-body text-xs text-gray-400">
            No images yet. Add images to showcase this variant.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {images.map((image) => (
            <div
              key={image.id}
              className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200"
            >
              <Image
                src={image.url}
                alt={image.altText || "Variant image"}
                fill
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => handleDelete(image.id)}
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
