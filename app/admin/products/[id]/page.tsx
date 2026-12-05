"use client";

import { answered } from "@/lib/noAnswer";
import { thrownFields } from "@/lib/errors";
import { DetailPageSkeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { getProductById, getCategoryTreeView } from "@/app/actions/products";
import {
  updateProduct,
  uploadProductImages,
  deleteProductImage,
  saveProductImageOrder,
} from "@/app/actions/admin";
import { arrangeImages, imageOrderChanges } from "@/lib/imageOrder";
import { bulkCreateVariants } from "@/app/actions/variants";
import { VariantManagement } from "@/components/admin/VariantManagement";
import BulkVariantWizard from "@/components/admin/BulkVariantWizard";
import VisualImageGrid from "@/components/admin/VisualImageGrid";
import CategorySelector from "@/components/admin/CategorySelector";
import { savedLocallyManufactured } from "@/lib/adminProductForm";
import { BrandSelect } from "@/components/admin/BrandSelect";
import { brandPatch } from "@/lib/brands";
import type { Product, Category, BulkVariantInput } from "@/types/api";
import { toast } from "sonner";

interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

export const dynamic = "force-dynamic";

export default function AdminProductEditPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const productId = params.id as string;
  const isNewlyCreated = searchParams.get("created") === "true";

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    originalPrice: "",
    stockQuantity: "",
    sku: "",
    categoryIds: [] as string[],
    brandId: "",
    badges: [] as string[],
    inStock: true,
    isActive: true,
    isFeatured: false,
    isNewArrival: false,
    isLocallyManufactured: false,
    giftWrapAvailable: true,
  });

  useEffect(() => {
    async function fetchData() {
      try {
        setCategoriesLoading(true);
        const [productResponse, categoriesResponse] = await Promise.all([
          getProductById(productId, { admin: true }),
          getCategoryTreeView(),
        ]);

        if (productResponse.success && productResponse.data) {
          setProduct(productResponse.data);

          // Extract category IDs from the product's categories
          const categoryIds = productResponse.data.categories?.map((pc) => pc.category.id) || [];

          setFormData({
            name: productResponse.data.name,
            description: productResponse.data.description,
            price: String(productResponse.data.price),
            originalPrice: productResponse.data.originalPrice
              ? String(productResponse.data.originalPrice)
              : "",
            stockQuantity: String(productResponse.data.stockQuantity),
            sku: productResponse.data.sku,
            categoryIds: categoryIds,
            brandId: productResponse.data.brandId ?? "",
            badges: productResponse.data.badges || [],
            inStock: productResponse.data.inStock,
            isActive: productResponse.data.isActive,
            isFeatured: productResponse.data.isFeatured,
            isNewArrival: productResponse.data.isNewArrival,
            isLocallyManufactured: savedLocallyManufactured(productResponse.data),
            giftWrapAvailable: productResponse.data.giftWrapAvailable !== false,
          });

          // Set success message if newly created
          if (isNewlyCreated) {
            setSuccess("Product created successfully! Now you can add images below.");
          }
        } else {
          setError("Product not found");
        }

        if (categoriesResponse.success && categoriesResponse.data) {
          setCategories(categoriesResponse.data.categories);
        } else {
          setCategoriesError(categoriesResponse.message || "Failed to load categories");
        }
      } catch (err) {
        setError("Failed to load product");
        setCategoriesError(thrownFields(err).message || "An error occurred loading categories");
      } finally {
        setLoading(false);
        setCategoriesLoading(false);
      }
    }

    if (productId) {
      fetchData();
    }
  }, [productId, isNewlyCreated]);

  // Function to refetch product data
  const refetchProduct = async () => {
    try {
      const productResponse = await getProductById(productId, { admin: true });
      if (productResponse.success && productResponse.data) {
        setProduct(productResponse.data);
      }
    } catch (err) {
      console.error("Failed to refetch product:", err);
    }
  };

  // ── Bulk Variant Wizard ──────────────────────────────────────
  const [isBulkWizardOpen, setIsBulkWizardOpen] = useState(false);

  // The variant list loads its own data: a new key makes it read again after the wizard creates variants
  const [variantListVersion, setVariantListVersion] = useState(0);

  const handleBulkGenerate = async (variants: BulkVariantInput[]) => {
    const response = await answered(bulkCreateVariants(productId, variants));

    if (response.success) {
      const count = response.data?.count ?? variants.length;
      toast.success(`Created ${count} variant${count === 1 ? "" : "s"} successfully`);
      setVariantListVersion((version) => version + 1);
      await refetchProduct();
    } else {
      // Throwing lets the wizard show the error and stay open
      throw new Error(response.message || "Failed to create variants");
    }
  };

  // ── Visual Image Grid handlers ───────────────────────────────
  const handleProductImageUpload = async (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));

    const response = await answered(uploadProductImages(productId, formData));
    if (response.success) {
      await refetchProduct();
      toast.success("Images uploaded successfully");
    } else {
      // Said here: the image grid does not catch a thrown error
      toast.error(response.message || "Failed to upload images");
    }
  };

  const handleProductImageDelete = async (imageId: string) => {
    const response = await answered(deleteProductImage(productId, imageId));
    if (response.success) {
      await refetchProduct();
      toast.success("Image deleted successfully");
    } else {
      toast.error(response.message || "Failed to delete image");
    }
  };

  const [savingOrder, setSavingOrder] = useState(false);

  const handleImagesReorder = async (arranged: Array<{ id: string }>) => {
    const stored = product?.images ?? [];
    const changes = imageOrderChanges(stored, arranged);
    if (changes.length === 0) return;

    // Show the new order at once; if it cannot be saved, go back and read what is stored
    setSavingOrder(true);
    setProduct((saved) => saved && { ...saved, images: arrangeImages(stored, arranged) });
    const response = await answered(saveProductImageOrder(changes));
    if (response.success) {
      toast.success("Image order saved");
    } else {
      setProduct((saved) => saved && { ...saved, images: stored });
      toast.error(response.message || "Failed to save the image order");
    }
    await refetchProduct();
    setSavingOrder(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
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
        categoryIds: formData.categoryIds,
        // Sent only when changed from what is saved (spec 049 §3.2)
        ...brandPatch(product?.brandId ?? "", formData.brandId),
        badges: formData.badges,
        inStock: formData.inStock,
        isActive: formData.isActive,
        isFeatured: formData.isFeatured,
        isNewArrival: formData.isNewArrival,
        locallyManufactured: formData.isLocallyManufactured,
        giftWrapAvailable: formData.giftWrapAvailable,
      });

      if (!result.success) {
        throw new Error(result.message || "Failed to update product");
      }

      toast.success("Product updated successfully");
      // The next save compares with what was just saved, even if reading it back fails
      setProduct((saved) => saved && { ...saved, brandId: formData.brandId || null });
      await refetchProduct();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update product");
    } finally {
      setSaving(false);
    }
  };

  const toggleCategory = (categoryId: string) => {
    setFormData((prev) => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(categoryId)
        ? prev.categoryIds.filter((id) => id !== categoryId)
        : [...prev.categoryIds, categoryId],
    }));
  };

  const toggleBadge = (badge: string) => {
    setFormData((prev) => {
      const currentBadges = prev.badges;

      // If badge is already selected, remove it
      if (currentBadges.includes(badge)) {
        return {
          ...prev,
          badges: currentBadges.filter((b) => b !== badge),
        };
      }

      // If already have 2 badges, don't add more
      if (currentBadges.length >= 2) {
        return prev;
      }

      // Add the badge
      return {
        ...prev,
        badges: [...currentBadges, badge],
      };
    });
  };

  if (loading) {
    return <DetailPageSkeleton label="Loading product" panels={[160, 280, 200]} />;
  }

  if (error && !product) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600">{error}</div>
        <button
          onClick={() => router.push("/admin/products")}
          className="mt-4 px-4 py-2 bg-ibd-navy text-white rounded-lg font-body"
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
            <h1 className="font-heading text-2xl text-ibd-dark mb-2">Edit Product</h1>
            <p className="font-body text-sm text-gray-500">
              Update product details and manage images
            </p>
          </div>
          <button
            onClick={() => router.push("/admin/products")}
            className="px-4 py-2 border border-gray-200 rounded-lg font-body text-sm text-gray-600 hover:bg-gray-50"
          >
            Back to Products
          </button>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-600 font-body">
          {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600 font-body">
          {error}
        </div>
      )}

      {/* Product Form */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-body font-bold text-lg mb-4">Product Information</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="page-product-name" className="block font-body font-bold text-sm mb-2">
                Product Name *
              </label>
              <input
                id="page-product-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
            </div>

            <div>
              <label htmlFor="page-sku" className="block font-body font-bold text-sm mb-2">
                SKU *
              </label>
              <input
                id="page-sku"
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
            </div>

            <div>
              <label htmlFor="page-price" className="block font-body font-bold text-sm mb-2">
                Price *
              </label>
              <input
                id="page-price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
              <p className="font-body text-xs text-gray-400 mt-1">Current selling price</p>
            </div>

            <div>
              <label
                htmlFor="page-original-price"
                className="block font-body font-bold text-sm mb-2"
              >
                Original Price
              </label>
              <input
                id="page-original-price"
                type="number"
                step="0.01"
                value={formData.originalPrice}
                onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
              <p className="font-body text-xs text-gray-400 mt-1">
                Optional: Price before discount
              </p>
            </div>

            <div>
              <label
                htmlFor="page-stock-quantity"
                className="block font-body font-bold text-sm mb-2"
              >
                Stock Quantity *
              </label>
              <input
                id="page-stock-quantity"
                type="number"
                value={formData.stockQuantity}
                onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="page-description" className="block font-body font-bold text-sm mb-2">
              Description *
            </label>
            <textarea
              id="page-description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              rows={4}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
            />
          </div>

          <BrandSelect
            value={formData.brandId}
            onChange={(brandId) => setFormData((prev) => ({ ...prev, brandId }))}
            current={product?.brand}
            labelClassName="block font-body font-bold text-sm mb-2"
          />

          <div>
            <label className="block font-body font-bold text-sm mb-3">
              Categories * (Select at least one)
            </label>
            <CategorySelector
              categories={categories}
              selectedIds={formData.categoryIds}
              onToggle={toggleCategory}
              loading={categoriesLoading}
              error={categoriesError}
            />
          </div>

          {/* Badges */}
          <div>
            <label className="block font-body font-bold text-sm mb-1">Product Badges</label>
            <p className="font-body text-xs text-gray-500 mb-3">
              Select up to 2 manual badges (automatic badges will be added based on product data)
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { value: "SALE", label: "Sale", color: "bg-red-500" },
                { value: "HOT", label: "Hot", color: "bg-orange-500" },
                { value: "NEW", label: "New", color: "bg-green-500" },
                { value: "LIMITED", label: "Limited", color: "bg-purple-500" },
              ].map((badge) => (
                <button
                  key={badge.value}
                  type="button"
                  onClick={() => toggleBadge(badge.value)}
                  disabled={!formData.badges.includes(badge.value) && formData.badges.length >= 2}
                  className={`p-3 rounded-xl border-2 transition-all font-body text-sm font-bold flex items-center justify-center gap-2 ${
                    formData.badges.includes(badge.value)
                      ? `${badge.color} text-white border-transparent`
                      : "border-gray-200 text-gray-600 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${formData.badges.includes(badge.value) ? "bg-white" : badge.color}`}
                  />
                  {badge.label}
                </button>
              ))}
            </div>

            {formData.badges.length > 0 && (
              <p className="font-body text-xs text-gray-500 mt-3">
                {formData.badges.length} {formData.badges.length === 1 ? "badge" : "badges"}{" "}
                selected
                {formData.badges.length >= 2 && " (maximum reached)"}
              </p>
            )}
          </div>

          <div className="flex gap-6 flex-wrap">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.inStock}
                onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-body text-sm">In Stock</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-body text-sm">Active</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isFeatured}
                onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-body text-sm">Featured</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isNewArrival}
                onChange={(e) => setFormData({ ...formData, isNewArrival: e.target.checked })}
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-body text-sm">New Arrival</span>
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
              <span className="font-body text-sm">Locally Manufactured</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.giftWrapAvailable}
                onChange={(e) => setFormData({ ...formData, giftWrapAvailable: e.target.checked })}
                className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
              />
              <span className="font-body text-sm">Gift wrap available</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-ibd-navy text-white rounded-lg font-body font-bold hover:bg-ibd-navy/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>

      {/* Product Images */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-body font-bold text-lg mb-4">Product Images</h2>
        <VisualImageGrid
          images={(product?.images || []).map((img) => ({
            id: img.id,
            url: img.url,
            altText: img.altText,
            isPrimary: img.displayOrder === 0,
          }))}
          onImagesChange={handleImagesReorder}
          busy={savingOrder}
          onUpload={handleProductImageUpload}
          onDelete={handleProductImageDelete}
          maxImages={5}
          uploadLabel="Upload Images"
          emptyMessage="No images yet. Upload the first image for this product."
        />
      </div>

      {/* Product Variants */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-body font-bold text-lg">Product Variants</h2>
          <button
            type="button"
            onClick={() => setIsBulkWizardOpen(true)}
            className="px-4 py-2 bg-ibd-navy text-white rounded-lg font-body font-bold text-sm hover:bg-ibd-dark transition-colors shrink-0"
          >
            ⚡ Bulk Generate
          </button>
        </div>
        <VariantManagement
          key={variantListVersion}
          productId={productId}
          onSuccess={async () => {
            await refetchProduct();
          }}
        />
      </div>

      {/* Bulk Variant Generator Wizard */}
      <BulkVariantWizard
        isOpen={isBulkWizardOpen}
        onClose={() => setIsBulkWizardOpen(false)}
        productId={productId}
        productSku={product?.sku ?? ""}
        onGenerate={handleBulkGenerate}
      />
    </div>
  );
}
