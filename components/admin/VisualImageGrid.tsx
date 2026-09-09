"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { Upload, X, AlertCircle, ImageIcon } from "lucide-react";
import { SortableImageItem } from "./SortableImageItem";

interface ImageItem {
  id: string;
  url: string;
  altText?: string;
  isPrimary?: boolean;
}

interface VisualImageGridProps {
  images: ImageItem[];
  onImagesChange: (images: ImageItem[]) => void;
  onUpload: (files: File[]) => Promise<void>;
  onDelete: (imageId: string) => Promise<void>;
  onSetPrimary?: (imageId: string) => Promise<void>;
  maxImages?: number;
  uploadLabel?: string;
  emptyMessage?: string;
  uploading?: boolean;
}

export default function VisualImageGrid({
  images,
  onImagesChange,
  onUpload,
  onDelete,
  onSetPrimary,
  maxImages = 10,
  uploadLabel = "Upload Images",
  emptyMessage = "No images yet. Upload your first image to get started.",
  uploading = false,
}: VisualImageGridProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draggedImage, setDraggedImage] = useState<ImageItem | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id as string);
    const image = images.find((img) => img.id === active.id);
    setDraggedImage(image || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = images.findIndex((img) => img.id === active.id);
      const newIndex = images.findIndex((img) => img.id === over.id);

      const reorderedImages = arrayMove(images, oldIndex, newIndex);
      onImagesChange(reorderedImages);
    }

    setActiveId(null);
    setDraggedImage(null);
  };

  const handleDragCancel = () => {
    setActiveId(null);
    setDraggedImage(null);
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const remainingSlots = maxImages - images.length;

    if (fileArray.length > remainingSlots) {
      alert(`You can only upload ${remainingSlots} more image(s)`);
      return;
    }

    await onUpload(fileArray);
    event.target.value = ""; // Reset input
  };

  const handleDelete = async (imageId: string) => {
    if (confirm("Are you sure you want to delete this image?")) {
      setDeleting(imageId);
      try {
        await onDelete(imageId);
      } finally {
        setDeleting(null);
      }
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    if (onSetPrimary) {
      await onSetPrimary(imageId);
    }
  };

  // Drag and drop file upload
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  };

  const handleDragOverEvent = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);

    const files = Array.from(e.dataTransfer.files).filter((file) =>
      file.type.startsWith("image/")
    );

    if (files.length === 0) {
      alert("Please drop image files only");
      return;
    }

    const remainingSlots = maxImages - images.length;
    if (files.length > remainingSlots) {
      alert(`You can only upload ${remainingSlots} more image(s)`);
      return;
    }

    await onUpload(files);
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        className={`border-2 border-dashed rounded-xl p-6 transition-colors ${
          dragOver
            ? "border-ibd-navy bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        } ${images.length >= maxImages ? "opacity-50 pointer-events-none" : ""}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOverEvent}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center justify-center text-center">
          <Upload className="w-10 h-10 text-gray-400 mb-3" />
          <p className="text-sm font-medium text-gray-900 mb-1">
            {uploadLabel}
          </p>
          <p className="text-xs text-gray-500 mb-4">
            Drag and drop or click to browse
          </p>
          <label className="cursor-pointer">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              disabled={uploading || images.length >= maxImages}
              className="hidden"
            />
            <span
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
                uploading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-ibd-navy hover:bg-ibd-dark"
              }`}
            >
              {uploading ? "Uploading..." : "Choose Files"}
            </span>
          </label>
          <p className="text-xs text-gray-500 mt-2">
            {images.length} / {maxImages} images
          </p>
        </div>
      </div>

      {/* Error/Info Messages */}
      {images.length >= maxImages && (
        <div className="flex items-start gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-orange-900">Maximum images reached</p>
            <p className="text-xs text-orange-700 mt-0.5">
              Delete some images to upload new ones
            </p>
          </div>
        </div>
      )}

      {/* Image Grid */}
      {images.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-300 rounded-xl bg-gray-50">
          <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-900 mb-1">No images yet</p>
          <p className="text-sm text-gray-500">{emptyMessage}</p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext items={images.map((img) => img.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {images.map((image) => (
                <SortableImageItem
                  key={image.id}
                  id={image.id}
                  image={image}
                  isDeleting={deleting === image.id}
                  onDelete={handleDelete}
                  onSetPrimary={handleSetPrimary}
                  showPrimaryBadge={!!onSetPrimary}
                />
              ))}
            </div>
          </SortableContext>

          {/* Drag Overlay */}
          <DragOverlay>
            {draggedImage ? (
              <div className="relative w-32 h-32 rounded-lg overflow-hidden shadow-2xl border-2 border-ibd-navy opacity-90">
                <Image
                  src={draggedImage.url}
                  alt={draggedImage.altText || "Dragging"}
                  fill
                  className="object-cover"
                  sizes="128px"
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Helper Text */}
      {images.length > 1 && (
        <p className="text-xs text-gray-500 text-center">
          💡 Tip: Drag images to reorder them. The first image is the primary image.
        </p>
      )}
    </div>
  );
}
