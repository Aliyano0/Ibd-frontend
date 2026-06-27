'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { getProductById } from '@/app/actions/products';
import { updateProduct } from '@/app/actions/admin';
import { ProductImageUpload } from '@/components/admin/ProductImageUpload';
import type { Product } from '@/types/api';

export default function AdminProductEditPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const productId = params.id as string;
  const isNewlyCreated = searchParams.get('created') === 'true';

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    stockQuantity: '',
    sku: '',
    inStock: true,
    isActive: true,
    isFeatured: false,
    isNewArrival: false,
    isLocallyManufactured: false,
  });

  useEffect(() => {
    async function fetchProduct() {
      try {
        const response = await getProductById(productId);
        if (response.success && response.data) {
          setProduct(response.data);
          setFormData({
            name: response.data.name,
            description: response.data.description,
            price: String(response.data.price),
            originalPrice: response.data.originalPrice ? String(response.data.originalPrice) : '',
            stockQuantity: String(response.data.stockQuantity),
            sku: response.data.sku,
            inStock: response.data.inStock,
            isActive: response.data.isActive,
            isFeatured: response.data.isFeatured,
            isNewArrival: response.data.isNewArrival,
            isLocallyManufactured: response.data.isLocallyManufactured,
          });

          // Set success message if newly created
          if (isNewlyCreated) {
            setSuccess('Product created successfully! Now you can add images below.');
          }
        } else {
          setError('Product not found');
        }
      } catch (err) {
        setError('Failed to load product');
      } finally {
        setLoading(false);
      }
    }

    if (productId) {
      fetchProduct();
    }
  }, [productId, isNewlyCreated]);

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await updateProduct(productId, {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
        stockQuantity: parseInt(formData.stockQuantity),
        sku: formData.sku,
        inStock: formData.inStock,
        isActive: formData.isActive,
        isFeatured: formData.isFeatured,
        isNewArrival: formData.isNewArrival,
        locallyManufactured: formData.isLocallyManufactured,
      });

      if (!result.success) {
        throw new Error(result.message || 'Failed to update product');
      }

      setSuccess('Product updated successfully');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-ibd-navy border-t-transparent" />
          <p className="font-jaldi text-sm text-gray-500 mt-3">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error && !product) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600">
          {error}
        </div>
        <button
          onClick={() => router.push('/admin/products')}
          className="mt-4 px-4 py-2 bg-ibd-navy text-white rounded-lg font-jaldi"
        >
          Back to Products
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-jacquesShadow text-2xl text-ibd-dark uppercase tracking-wide mb-2">
              Edit Product
            </h1>
            <p className="font-jaldi text-sm text-gray-500">
              Update product details and manage images
            </p>
          </div>
          <button
            onClick={() => router.push('/admin/products')}
            className="px-4 py-2 border border-gray-200 rounded-lg font-jaldi text-sm text-gray-600 hover:bg-gray-50"
          >
            Back to Products
          </button>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-600 font-jaldi">
          {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600 font-jaldi">
          {error}
        </div>
      )}

      {/* Product Form */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-jaldi font-bold text-lg mb-4">Product Information</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-jaldi font-bold text-sm mb-2">
                Product Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
            </div>

            <div>
              <label className="block font-jaldi font-bold text-sm mb-2">SKU *</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
            </div>

            <div>
              <label className="block font-jaldi font-bold text-sm mb-2">Price *</label>
              <input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
              <p className="font-jaldi text-xs text-gray-400 mt-1">
                Current selling price
              </p>
            </div>

            <div>
              <label className="block font-jaldi font-bold text-sm mb-2">
                Original Price
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.originalPrice}
                onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
              <p className="font-jaldi text-xs text-gray-400 mt-1">
                Optional: Price before discount
              </p>
            </div>

            <div>
              <label className="block font-jaldi font-bold text-sm mb-2">
                Stock Quantity *
              </label>
              <input
                type="number"
                value={formData.stockQuantity}
                onChange={(e) =>
                  setFormData({ ...formData, stockQuantity: e.target.value })
                }
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
            </div>
          </div>

          <div>
            <label className="block font-jaldi font-bold text-sm mb-2">
              Description *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              required
              rows={4}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
            />
          </div>

          <div className="flex gap-6">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.inStock}
                onChange={(e) =>
                  setFormData({ ...formData, inStock: e.target.checked })
                }
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-jaldi text-sm">In Stock</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData({ ...formData, isActive: e.target.checked })
                }
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-jaldi text-sm">Active</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isFeatured}
                onChange={(e) =>
                  setFormData({ ...formData, isFeatured: e.target.checked })
                }
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-jaldi text-sm">Featured</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isNewArrival}
                onChange={(e) =>
                  setFormData({ ...formData, isNewArrival: e.target.checked })
                }
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-jaldi text-sm">New Arrival</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isLocallyManufactured}
                onChange={(e) =>
                  setFormData({ ...formData, isLocallyManufactured: e.target.checked })
                }
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-jaldi text-sm">Locally Manufactured</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-ibd-navy text-white rounded-lg font-jaldi font-bold hover:bg-ibd-navy/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Product Images */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-jaldi font-bold text-lg mb-4">Product Images</h2>
        <ProductImageUpload
          productId={productId}
          existingImages={product?.images || []}
          onUploadComplete={() => {
            // Refresh product data to show new images
            setSuccess('Images updated successfully');
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}
