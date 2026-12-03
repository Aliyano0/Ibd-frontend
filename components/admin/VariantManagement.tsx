"use client";

import { thrownFields } from "@/lib/errors";
import { formatRs } from "@/lib/shipping";
import { useState, useEffect, useCallback, useRef } from "react";
import type { ProductVariant } from "@/types/api";
import {
  getProductVariants,
  createVariant,
  updateVariant,
  deleteVariant,
  setDefaultVariant,
} from "@/app/actions/variants";
import { getVariantImages, type VariantImage } from "@/app/actions/variant-images";
import { VariantImageUpload } from "./VariantImageUpload";
import VariantImagePreview from "./VariantImagePreview";
import { toast } from "sonner";

interface VariantManagementProps {
  productId: string;
  onSuccess?: () => void;
}

interface VariantFormData {
  name: string;
  sku: string;
  price: string;
  originalPrice: string;
  stockQuantity: string;
  attributes: {
    size?: string;
    color?: string;
    bindingType?: string;
    paperQuality?: string;
    pageCount?: string;
    material?: string;
    packSize?: string;
  };
  isActive: boolean;
  isDefault: boolean;
}

const emptyFormData: VariantFormData = {
  name: "",
  sku: "",
  price: "",
  originalPrice: "",
  stockQuantity: "",
  attributes: {},
  isActive: true,
  isDefault: false,
};

export function VariantManagement({ productId, onSuccess }: VariantManagementProps) {
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [formData, setFormData] = useState<VariantFormData>(emptyFormData);

  // Image state
  const [variantImages, setVariantImages] = useState<VariantImage[]>([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  // The variant whose pictures the open form is showing; answers for any other one are not its pictures
  const formImagesFor = useRef<string | null>(null);

  // Per-variant image map for the list previews
  const [variantImagesMap, setVariantImagesMap] = useState<Record<string, VariantImage[]>>({});

  const fetchVariants = useCallback(async () => {
    try {
      const response = await getProductVariants(productId, { admin: true });

      if (response.success && response.data) {
        const variantList = response.data.variants || [];
        setVariants(variantList);

        // Load images for every variant in parallel so list rows can show previews
        const imageResults = await Promise.all(
          variantList.map((variant) =>
            getVariantImages(variant.id, { admin: true }).catch(() => null),
          ),
        );
        const imagesMap: Record<string, VariantImage[]> = {};
        variantList.forEach((variant, index) => {
          const result = imageResults[index];
          if (result?.success && result.data) {
            imagesMap[variant.id] = result.data;
          }
        });
        setVariantImagesMap(imagesMap);
      } else {
        setError(response.message || "Failed to load variants");
      }
    } catch {
      setError("Failed to load variants");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    fetchVariants();
  }, [fetchVariants]);

  const handleOpenModal = (variant?: ProductVariant) => {
    if (variant) {
      const attrs =
        typeof variant.attributes === "string"
          ? JSON.parse(variant.attributes)
          : variant.attributes;

      setEditingVariant(variant);
      setFormData({
        name: variant.name,
        sku: variant.sku,
        price: String(variant.price),
        originalPrice: variant.originalPrice ? String(variant.originalPrice) : "",
        stockQuantity: String(variant.stockQuantity),
        attributes: attrs || {},
        isActive: variant.isActive ?? true,
        isDefault: variant.isDefault ?? false,
      });

      // Load variant images if editing
      formImagesFor.current = variant.id;
      setVariantImages([]);
      setImagesLoading(true);
      loadVariantImages(variant.id);
    } else {
      setEditingVariant(null);
      setFormData(emptyFormData);
      formImagesFor.current = null;
      setVariantImages([]);
      setImagesLoading(false);
    }
    setIsModalOpen(true);
    setError("");
    setSuccess("");
  };

  const loadVariantImages = async (variantId: string) => {
    try {
      const response = await getVariantImages(variantId, { admin: true });
      if (response.success && response.data) {
        if (formImagesFor.current === variantId) setVariantImages(response.data);
        // Keep the list-row preview in sync with the edited variant's images
        setVariantImagesMap((prev) => ({ ...prev, [variantId]: response.data! }));
      }
    } catch (err) {
      console.error("Failed to load variant images", err);
    } finally {
      if (formImagesFor.current === variantId) setImagesLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingVariant(null);
    setFormData(emptyFormData);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setError("");

    try {
      const variantData = {
        productId,
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        price: parseFloat(formData.price),
        originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
        stockQuantity: parseInt(formData.stockQuantity),
        attributes: formData.attributes,
        isActive: formData.isActive,
        isDefault: formData.isDefault,
      };

      let response;
      if (editingVariant) {
        response = await updateVariant(editingVariant.id, variantData);
      } else {
        response = await createVariant(variantData);
      }

      if (response.success) {
        toast.success(
          editingVariant ? "Variant updated successfully" : "Variant created successfully",
        );
        handleCloseModal();

        if (response.data && !editingVariant) {
          // Optimistic append of the newly created variant so the list updates
          // immediately without waiting for a backend re-fetch (prevents the
          // "requires a reload to show new variants" symptom)
          const createdVariant = response.data;
          setVariants((prev) => [...prev, createdVariant]);
          // Kick off image fetch for the new variant in the background
          getVariantImages(createdVariant.id, { admin: true })
            .then((imgRes) => {
              if (imgRes.success && imgRes.data) {
                setVariantImagesMap((prev) => ({ ...prev, [createdVariant.id]: imgRes.data! }));
              }
            })
            .catch(() => {});
        } else if (response.data) {
          // Optimistic update for edited variants
          const updatedVariant = response.data;
          setVariants((prev) => prev.map((v) => (v.id === updatedVariant.id ? updatedVariant : v)));
        } else {
          fetchVariants();
        }

        onSuccess?.();
      } else {
        toast.error(response.message || "Failed to save variant");
      }
    } catch (err) {
      toast.error(thrownFields(err).message || "An error occurred");
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async (variantId: string, variantName: string) => {
    if (!confirm(`Delete variant "${variantName}"?`)) return;

    try {
      const response = await deleteVariant(variantId);

      if (response.success) {
        toast.success("Variant deleted successfully");
        fetchVariants();
        onSuccess?.();
      } else {
        toast.error(response.message || "Failed to delete variant");
      }
    } catch (err) {
      toast.error(thrownFields(err).message || "An error occurred");
    }
  };

  const handleSetDefault = async (variantId: string) => {
    try {
      const response = await setDefaultVariant(productId, variantId);

      if (response.success) {
        toast.success("Default variant updated successfully");
        fetchVariants();
      } else {
        toast.error(response.message || "Failed to set default variant");
      }
    } catch (err) {
      toast.error(thrownFields(err).message || "An error occurred");
    }
  };

  const updateAttribute = (key: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        [key]: value || undefined,
      },
    }));
  };

  const formatAttributes = (attrs: string | Record<string, unknown> | null | undefined) => {
    if (!attrs) return "No attributes";
    const parsed =
      typeof attrs === "string" ? (JSON.parse(attrs) as Record<string, unknown>) : attrs;
    const entries = Object.entries(parsed).filter(([_, v]) => v);
    if (entries.length === 0) return "No attributes";
    return entries.map(([k, v]) => `${k}: ${v}`).join(", ");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-ibd-navy border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-body font-bold text-base">Product Variants</h3>
          <p className="font-body text-xs text-gray-500 mt-1">
            {variants.length} {variants.length === 1 ? "variant" : "variants"}
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="bg-ibd-navy text-white px-4 py-2 rounded-lg font-body font-bold text-sm hover:bg-ibd-dark transition-colors"
        >
          + Add Variant
        </button>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-600 font-body text-sm">
          {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-600 font-body text-sm">
          {error}
        </div>
      )}

      {/* Variants List */}
      {variants.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-lg p-12 text-center">
          <p className="font-body text-sm text-gray-400">
            No variants yet. Add variants to offer different options.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {variants.map((variant) => (
            <div
              key={variant.id}
              className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-body font-bold text-sm text-ibd-dark">{variant.name}</p>
                    {variant.isDefault && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-body font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        Default
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-body font-bold ${
                        variant.isActive
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : "bg-gray-100 text-gray-600 border border-gray-200"
                      }`}
                    >
                      {variant.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-600 font-body mb-2">
                    <p>
                      <span className="text-gray-400">SKU:</span> {variant.sku}
                    </p>
                    <p>
                      <span className="text-gray-400">Price:</span> {formatRs(variant.price)}
                    </p>
                    <p>
                      <span className="text-gray-400">Stock:</span> {variant.stockQuantity}
                    </p>
                  </div>

                  <p className="font-body text-xs text-gray-500 truncate">
                    {formatAttributes(variant.attributes)}
                  </p>

                  {(variantImagesMap[variant.id]?.length ?? 0) > 0 && (
                    <div className="mt-3">
                      <VariantImagePreview
                        images={variantImagesMap[variant.id]}
                        variantName={variant.name}
                        maxPreviewImages={3}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {!variant.isDefault && (
                    <button
                      onClick={() => handleSetDefault(variant.id)}
                      className="px-3 py-1.5 text-xs font-body font-bold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenModal(variant)}
                    className="px-3 py-1.5 text-xs font-body font-bold text-ibd-navy border border-ibd-navy rounded-lg hover:bg-ibd-navy hover:text-white transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(variant.id, variant.name)}
                    className="px-3 py-1.5 text-xs font-body font-bold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b border-gray-100 z-10">
              <h2 className="font-heading text-xl text-ibd-dark">
                {editingVariant ? "Edit Variant" : "Add Variant"}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="variantmanagement-variant-name"
                    className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                  >
                    Variant Name *
                  </label>
                  <input
                    id="variantmanagement-variant-name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                    placeholder="e.g., Large - Blue"
                  />
                </div>

                <div>
                  <label
                    htmlFor="variantmanagement-sku"
                    className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                  >
                    SKU *
                  </label>
                  <input
                    id="variantmanagement-sku"
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                    placeholder="Unique SKU"
                  />
                </div>

                <div>
                  <label
                    htmlFor="variantmanagement-price"
                    className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                  >
                    Price *
                  </label>
                  <input
                    id="variantmanagement-price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label
                    htmlFor="variantmanagement-original-price"
                    className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                  >
                    Original Price{" "}
                    <span className="text-gray-400 normal-case text-xs">
                      (optional, for discount)
                    </span>
                  </label>
                  <input
                    id="variantmanagement-original-price"
                    type="number"
                    step="0.01"
                    value={formData.originalPrice}
                    onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label
                    htmlFor="variantmanagement-stock-quantity"
                    className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                  >
                    Stock Quantity *
                  </label>
                  <input
                    id="variantmanagement-stock-quantity"
                    type="number"
                    value={formData.stockQuantity}
                    onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Attributes */}
              <div className="border-t border-gray-100 pt-4">
                <h3 className="font-body font-bold text-sm mb-3">Variant Attributes</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="variantmanagement-size"
                      className="block font-body text-xs text-gray-500 mb-1.5"
                    >
                      Size
                    </label>
                    <input
                      id="variantmanagement-size"
                      type="text"
                      value={formData.attributes.size || ""}
                      onChange={(e) => updateAttribute("size", e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                      placeholder="e.g., A4, 2x3 ft"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="variantmanagement-color"
                      className="block font-body text-xs text-gray-500 mb-1.5"
                    >
                      Color
                    </label>
                    <input
                      id="variantmanagement-color"
                      type="text"
                      value={formData.attributes.color || ""}
                      onChange={(e) => updateAttribute("color", e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                      placeholder="e.g., Blue, Red"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="variantmanagement-binding-type"
                      className="block font-body text-xs text-gray-500 mb-1.5"
                    >
                      Binding Type
                    </label>
                    <input
                      id="variantmanagement-binding-type"
                      type="text"
                      value={formData.attributes.bindingType || ""}
                      onChange={(e) => updateAttribute("bindingType", e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                      placeholder="e.g., Spiral, Hardbound"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="variantmanagement-paper-quality"
                      className="block font-body text-xs text-gray-500 mb-1.5"
                    >
                      Paper Quality
                    </label>
                    <input
                      id="variantmanagement-paper-quality"
                      type="text"
                      value={formData.attributes.paperQuality || ""}
                      onChange={(e) => updateAttribute("paperQuality", e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                      placeholder="e.g., 80 GSM, Premium"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="variantmanagement-page-count"
                      className="block font-body text-xs text-gray-500 mb-1.5"
                    >
                      Page Count
                    </label>
                    <input
                      id="variantmanagement-page-count"
                      type="number"
                      value={formData.attributes.pageCount || ""}
                      onChange={(e) => updateAttribute("pageCount", e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                      placeholder="e.g., 100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="variantmanagement-material"
                      className="block font-body text-xs text-gray-500 mb-1.5"
                    >
                      Material
                    </label>
                    <input
                      id="variantmanagement-material"
                      type="text"
                      value={formData.attributes.material || ""}
                      onChange={(e) => updateAttribute("material", e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                      placeholder="e.g., PVC, Leather"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="variantmanagement-pack-size"
                      className="block font-body text-xs text-gray-500 mb-1.5"
                    >
                      Pack Size
                    </label>
                    <input
                      id="variantmanagement-pack-size"
                      type="number"
                      value={formData.attributes.packSize || ""}
                      onChange={(e) => updateAttribute("packSize", e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                      placeholder="e.g., 12"
                    />
                  </div>
                </div>
              </div>

              {/* Variant Images - Only show when editing existing variant */}
              {editingVariant && (
                <div className="border-t border-gray-100 pt-4">
                  <VariantImageUpload
                    variantId={editingVariant.id}
                    images={variantImages}
                    loading={imagesLoading}
                    onImagesChange={() => loadVariantImages(editingVariant.id)}
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
                  />
                  <div>
                    <p className="font-body font-bold text-sm text-ibd-dark">Active</p>
                    <p className="font-body text-xs text-gray-500">
                      Variant is available for purchase
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isDefault}
                    onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                    className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
                  />
                  <div>
                    <p className="font-body font-bold text-sm text-ibd-dark">Set as Default</p>
                    <p className="font-body text-xs text-gray-500">
                      Pre-selected when customers view this product
                    </p>
                  </div>
                </label>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 font-body text-sm">
                  {error}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="flex-1 bg-ibd-navy text-white px-6 py-3 rounded-xl font-body font-bold text-sm hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {modalLoading
                    ? "Saving..."
                    : editingVariant
                      ? "Update Variant"
                      : "Create Variant"}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={modalLoading}
                  className="px-6 py-3 rounded-xl font-body font-bold text-sm border-2 border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
