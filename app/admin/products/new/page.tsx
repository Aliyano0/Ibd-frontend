"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createProduct } from "@/app/actions/admin";
import { getCategories } from "@/app/actions/products";
import type { Category } from "@/types/api";

export default function AddProductPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sku: "",
    price: "",
    originalPrice: "",
    stockQuantity: "",
    lowStockThreshold: "10",
    categoryIds: [] as string[],
    badges: [] as string[],
    inStock: true,
    isFeatured: false,
    isNewArrival: false,
    isLocallyManufactured: false,
    isActive: true,
  });

  useEffect(() => {
    async function fetchCategories() {
      const response = await getCategories();
      if (response.success && response.data) {
        setCategories(response.data.categories);
      }
    }
    fetchCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Validate required fields
      if (!formData.name.trim()) {
        setError("Product name is required");
        setLoading(false);
        return;
      }
      if (!formData.sku.trim()) {
        setError("SKU is required");
        setLoading(false);
        return;
      }
      if (!formData.price || parseFloat(formData.price) <= 0) {
        setError("Valid price is required");
        setLoading(false);
        return;
      }
      if (formData.categoryIds.length === 0) {
        setError("At least one category is required");
        setLoading(false);
        return;
      }

      // Generate slug from product name
      const slug = formData.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      const productData = {
        name: formData.name.trim(),
        slug,
        description: formData.description.trim(),
        sku: formData.sku.trim(),
        price: parseFloat(formData.price),
        originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
        stockQuantity: parseInt(formData.stockQuantity) || 0,
        lowStockThreshold: parseInt(formData.lowStockThreshold) || 10,
        categoryIds: formData.categoryIds,
        badges: formData.badges,
        inStock: formData.inStock,
        isFeatured: formData.isFeatured,
        isNewArrival: formData.isNewArrival,
        locallyManufactured: formData.isLocallyManufactured,
        isActive: formData.isActive,
      };

      const response = await createProduct(productData);

      if (response.success) {
        // Redirect to edit page to add images
        const productId = response.data?.id;
        if (productId) {
          router.push(`/admin/products/${productId}?created=true`);
        } else {
          router.push('/admin/products');
        }
      } else {
        setError(response.message || "Failed to create product");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const toggleCategory = (categoryId: string) => {
    setFormData(prev => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(categoryId)
        ? prev.categoryIds.filter(id => id !== categoryId)
        : [...prev.categoryIds, categoryId]
    }));
  };

  const toggleBadge = (badge: string) => {
    setFormData(prev => {
      const currentBadges = prev.badges;

      // If badge is already selected, remove it
      if (currentBadges.includes(badge)) {
        return {
          ...prev,
          badges: currentBadges.filter(b => b !== badge)
        };
      }

      // If already have 2 badges, don't add more
      if (currentBadges.length >= 2) {
        return prev;
      }

      // Add the badge
      return {
        ...prev,
        badges: [...currentBadges, badge]
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <div>
            <h1 className="font-jacquesShadow text-2xl text-ibd-dark uppercase tracking-wide">
              Add New Product
            </h1>
            <p className="font-jaldi text-sm text-gray-500">
              Create a new product in your catalog
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">
            Basic Information
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                Product Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                placeholder="e.g., Classic Pencil Set"
              />
            </div>

            <div>
              <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                Description *
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
                rows={4}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 resize-none"
                placeholder="Detailed product description..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                  SKU *
                </label>
                <input
                  type="text"
                  name="sku"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="e.g., PEN-001"
                />
              </div>
            </div>

            <div>
              <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-3">
                Categories * (Select at least one)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={formData.categoryIds.includes(cat.id)}
                      onChange={() => toggleCategory(cat.id)}
                      className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
                    />
                    <span className="font-jaldi text-sm text-ibd-dark">{cat.name}</span>
                  </label>
                ))}
              </div>
              {formData.categoryIds.length > 0 && (
                <p className="font-jaldi text-xs text-gray-500 mt-2">
                  {formData.categoryIds.length} {formData.categoryIds.length === 1 ? 'category' : 'categories'} selected
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Badges */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-2">
            Product Badges
          </h2>
          <p className="font-jaldi text-xs text-gray-500 mb-4">
            Select up to 2 manual badges (automatic badges will be added based on product data)
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { value: 'SALE', label: 'Sale', color: 'bg-red-500' },
              { value: 'HOT', label: 'Hot', color: 'bg-orange-500' },
              { value: 'NEW', label: 'New', color: 'bg-green-500' },
              { value: 'LIMITED', label: 'Limited', color: 'bg-purple-500' }
            ].map((badge) => (
              <button
                key={badge.value}
                type="button"
                onClick={() => toggleBadge(badge.value)}
                disabled={!formData.badges.includes(badge.value) && formData.badges.length >= 2}
                className={`p-3 rounded-xl border-2 transition-all font-jaldi text-sm font-bold flex items-center justify-center gap-2 ${
                  formData.badges.includes(badge.value)
                    ? `${badge.color} text-white border-transparent`
                    : 'border-gray-200 text-gray-600 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${formData.badges.includes(badge.value) ? 'bg-white' : badge.color}`} />
                {badge.label}
              </button>
            ))}
          </div>

          {formData.badges.length > 0 && (
            <p className="font-jaldi text-xs text-gray-500 mt-3">
              {formData.badges.length} {formData.badges.length === 1 ? 'badge' : 'badges'} selected
              {formData.badges.length >= 2 && ' (maximum reached)'}
            </p>
          )}
        </div>

        {/* Pricing & Inventory */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">
            Pricing & Inventory
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                Price (Rs.) *
              </label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                placeholder="0.00"
              />
              <p className="font-jaldi text-xs text-gray-400 mt-1">
                Current selling price
              </p>
            </div>

            <div>
              <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                Original Price (Rs.)
              </label>
              <input
                type="number"
                name="originalPrice"
                value={formData.originalPrice}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                placeholder="0.00"
              />
              <p className="font-jaldi text-xs text-gray-400 mt-1">
                Optional: Price before discount
              </p>
            </div>

            <div>
              <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                Stock Quantity
              </label>
              <input
                type="number"
                name="stockQuantity"
                value={formData.stockQuantity}
                onChange={handleChange}
                min="0"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                Low Stock Threshold
              </label>
              <input
                type="number"
                name="lowStockThreshold"
                value={formData.lowStockThreshold}
                onChange={handleChange}
                min="0"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                placeholder="10"
              />
            </div>
          </div>
        </div>

        {/* Product Attributes */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">
            Product Attributes
          </h2>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
              <div>
                <p className="font-jaldi font-bold text-sm text-ibd-dark">In Stock</p>
                <p className="font-jaldi text-xs text-gray-500">Product is available for purchase</p>
              </div>
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, inStock: !prev.inStock }))}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  formData.inStock ? "bg-ibd-navy" : "bg-gray-200"
                }`}
              >
                <div
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    formData.inStock ? "translate-x-6" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
              <input
                type="checkbox"
                name="isFeatured"
                checked={formData.isFeatured}
                onChange={handleChange}
                className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
              />
              <div>
                <p className="font-jaldi font-bold text-sm text-ibd-dark">Featured Product</p>
                <p className="font-jaldi text-xs text-gray-500">Display this product prominently on the homepage</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
              <input
                type="checkbox"
                name="isNewArrival"
                checked={formData.isNewArrival}
                onChange={handleChange}
                className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
              />
              <div>
                <p className="font-jaldi font-bold text-sm text-ibd-dark">New Arrival</p>
                <p className="font-jaldi text-xs text-gray-500">Mark as a newly added product</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
              <input
                type="checkbox"
                name="isLocallyManufactured"
                checked={formData.isLocallyManufactured}
                onChange={handleChange}
                className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
              />
              <div>
                <p className="font-jaldi font-bold text-sm text-ibd-dark">Locally Manufactured</p>
                <p className="font-jaldi text-xs text-gray-500">Product is made locally</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
                className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
              />
              <div>
                <p className="font-jaldi font-bold text-sm text-ibd-dark">Active</p>
                <p className="font-jaldi text-xs text-gray-500">Product is visible to customers</p>
              </div>
            </label>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="font-jaldi text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-ibd-navy text-white px-6 py-3 rounded-xl font-jaldi font-bold text-sm hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Creating Product..." : "Create Product"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3 rounded-xl font-jaldi font-bold text-sm border-2 border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>

        <p className="font-jaldi text-xs text-gray-500">
          * Required fields. After creating the product, you'll be redirected to add images.
        </p>
      </form>
    </div>
  );
}
