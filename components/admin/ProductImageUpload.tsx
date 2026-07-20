'use client';

import { useState, useEffect } from 'react';
import { uploadProductImages, deleteProductImage } from '@/app/actions/admin';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import type { ProductImage } from '@/types/api';

interface ProductImageUploadProps {
  productId: string;
  existingImages?: ProductImage[];
  onUploadComplete?: () => void;
}

export function ProductImageUpload({
  productId,
  existingImages = [],
  onUploadComplete,
}: ProductImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [images, setImages] = useState<ProductImage[]>(existingImages);
  const router = useRouter();

  // Update local images state when existingImages prop changes
  useEffect(() => {
    setImages(existingImages);
  }, [existingImages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    console.log('[ProductImageUpload] Files selected:', files.length);
    console.log('[ProductImageUpload] Existing images:', images.length);

    // Validate total count (existing + new)
    if (images.length + files.length > 5) {
      const errorMsg = `Maximum 5 images allowed. You have ${images.length} existing image(s).`;
      console.error('[ProductImageUpload]', errorMsg);
      setError(errorMsg);
      return;
    }

    // Validate file types and sizes
    const validFiles: File[] = [];
    const previews: string[] = [];

    for (const file of files) {
      console.log('[ProductImageUpload] Validating file:', {
        name: file.name,
        type: file.type,
        size: file.size,
        sizeInMB: (file.size / (1024 * 1024)).toFixed(2) + 'MB'
      });

      const isValidType = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
      ].includes(file.type);
      const isValidSize = file.size <= 10 * 1024 * 1024; // 10MB

      if (!isValidType) {
        const errorMsg = `${file.name} is not a valid image type (JPEG, PNG, WebP only). Type: ${file.type}`;
        console.error('[ProductImageUpload]', errorMsg);
        setError(errorMsg);
        continue;
      }
      if (!isValidSize) {
        const errorMsg = `${file.name} exceeds 10MB limit (${(file.size / (1024 * 1024)).toFixed(2)}MB)`;
        console.error('[ProductImageUpload]', errorMsg);
        setError(errorMsg);
        continue;
      }

      validFiles.push(file);
      previews.push(URL.createObjectURL(file));
    }

    console.log('[ProductImageUpload] Valid files:', validFiles.length);
    setSelectedFiles(validFiles);
    setPreviewUrls(previews);
    if (validFiles.length > 0) {
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setError('Please select at least one image');
      return;
    }

    console.log('[ProductImageUpload] Starting upload...', {
      productId,
      fileCount: selectedFiles.length,
      files: selectedFiles.map(f => ({
        name: f.name,
        type: f.type,
        size: f.size,
        sizeInMB: (f.size / (1024 * 1024)).toFixed(2) + 'MB'
      }))
    });

    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      selectedFiles.forEach((file) => {
        formData.append('images', file);
        console.log('[ProductImageUpload] Appended file to FormData:', file.name);
      });

      console.log('[ProductImageUpload] Calling uploadProductImages action...');
      const result = await uploadProductImages(productId, formData);

      console.log('[ProductImageUpload] Upload result:', result);

      if (!result.success) {
        throw new Error(result.message || 'Upload failed');
      }

      // Cleanup preview URLs
      previewUrls.forEach((url) => URL.revokeObjectURL(url));

      // Reset form
      setSelectedFiles([]);
      setPreviewUrls([]);
      setSuccess(`Successfully uploaded ${result.data?.length || 0} image(s)`);

      console.log('[ProductImageUpload] Upload completed successfully');

      // Refresh the page to show new images
      router.refresh();

      // Call callback if provided
      onUploadComplete?.();
    } catch (err) {
      console.error('[ProductImageUpload] Upload error:', {
        error: err,
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined
      });
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!confirm('Are you sure you want to delete this image?')) return;

    setDeletingId(imageId);
    setError(null);
    setSuccess(null);

    try {
      const result = await deleteProductImage(productId, imageId);

      if (!result.success) {
        throw new Error(result.message || 'Delete failed');
      }

      // Update local state immediately for instant UI feedback
      setImages(prevImages => prevImages.filter(img => img.id !== imageId));
      setSuccess('Image deleted successfully');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Existing Images */}
      {images.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3">Existing Images</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {images.map((image, idx) => (
              <div key={image.id} className="relative group border rounded-lg overflow-hidden">
                <Image
                  src={image.url}
                  alt={image.altText || 'Product image'}
                  width={200}
                  height={200}
                  className="w-full h-40 object-cover"
                />
                <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                  #{idx + 1}
                </div>
                <button
                  onClick={() => handleDeleteImage(image.id)}
                  disabled={deletingId === image.id}
                  className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 rounded hover:bg-red-700 transition disabled:opacity-50 shadow-md"
                >
                  {deletingId === image.id ? 'Deleting...' : 'Delete'}
                </button>
                {image.aiAnalysis?.qualityScore && (
                  <div className="absolute bottom-2 left-2 bg-green-600 text-white text-xs px-2 py-1 rounded">
                    Quality: {image.aiAnalysis.qualityScore}
                  </div>
                )}
                {image.aiAnalysis?.tags && image.aiAnalysis.tags.length > 0 && (
                  <div className="absolute bottom-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                    {image.aiAnalysis.tags.length} tags
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload New Images */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Upload New Images</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Select Images (Max {5 - images.length} more)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              onChange={handleFileSelect}
              disabled={uploading || images.length >= 5}
              className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1">
              Accepted formats: JPEG, PNG, WebP. Max size: 10MB per image
            </p>
          </div>

          {/* Preview Selected Files */}
          {previewUrls.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">
                Selected: {selectedFiles.length} image(s)
              </p>
              <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                {previewUrls.map((url, idx) => (
                  <div key={idx} className="relative border rounded overflow-hidden">
                    <Image
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      width={150}
                      height={150}
                      className="w-full h-32 object-cover"
                    />
                    <p className="text-xs text-gray-600 p-1 truncate bg-gray-50">
                      {selectedFiles[idx].name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded border border-red-200">
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="p-3 bg-green-50 text-green-600 text-sm rounded border border-green-200">
              {success}
            </div>
          )}

          {/* Upload Button */}
          <button
            onClick={handleUpload}
            disabled={
              uploading || selectedFiles.length === 0 || images.length >= 5
            }
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {uploading ? 'Uploading...' : 'Upload Images'}
          </button>
        </div>
      </div>
    </div>
  );
}
