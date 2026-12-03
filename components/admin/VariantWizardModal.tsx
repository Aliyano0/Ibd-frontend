"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Plus, Trash2, AlertCircle } from "lucide-react";
import {
  createProductVariant,
  setDefaultVariant as setDefaultVariantAction,
} from "@/app/actions/admin";

interface VariantAttribute {
  name: string;
  values: string[];
}

interface VariantPreview {
  name: string;
  sku: string;
  attributes: Record<string, string>;
  price: number;
  stock: number;
  isDefault: boolean;
}

interface VariantWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  productName: string;
  productSku: string;
  basePrice: number;
  onSuccess: () => void;
}

const PRESET_ATTRIBUTES = {
  Size: ["Small", "Medium", "Large", "XL"],
  Color: ["Black", "White", "Blue", "Red"],
  Material: ["Paper", "Plastic", "Metal", "Wood"],
  Pattern: ["Plain", "Lined", "Grid", "Dotted"],
  Type: ["Standard", "Premium", "Deluxe"],
};

export default function VariantWizardModal({
  isOpen,
  onClose,
  productId,
  productName,
  productSku,
  basePrice,
  onSuccess,
}: VariantWizardModalProps) {
  const [step, setStep] = useState(1);
  const [attributes, setAttributes] = useState<VariantAttribute[]>([]);
  const [variants, setVariants] = useState<VariantPreview[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Custom attribute form state
  const [customName, setCustomName] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [customValues, setCustomValues] = useState<string[]>([]);

  // Reset state when the modal opens (adjusted during render)
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setStep(1);
      setAttributes([]);
      setVariants([]);
      setError(null);
      setCustomName("");
      setCustomValue("");
      setCustomValues([]);
    }
  }

  const addPresetAttribute = (name: string, values: string[]) => {
    if (attributes.some((attr) => attr.name === name)) {
      return; // Already added
    }
    setAttributes([...attributes, { name, values }]);
  };

  const addCustomAttribute = () => {
    if (!customName.trim() || customValues.length === 0) {
      return;
    }
    if (attributes.some((attr) => attr.name.toLowerCase() === customName.toLowerCase())) {
      setError("Attribute with this name already exists");
      return;
    }
    setAttributes([...attributes, { name: customName.trim(), values: customValues }]);
    setCustomName("");
    setCustomValue("");
    setCustomValues([]);
    setError(null);
  };

  const addCustomValue = () => {
    if (!customValue.trim()) return;
    if (customValues.includes(customValue.trim())) {
      setError("Value already added");
      return;
    }
    setCustomValues([...customValues, customValue.trim()]);
    setCustomValue("");
    setError(null);
  };

  const removeAttribute = (name: string) => {
    setAttributes(attributes.filter((attr) => attr.name !== name));
  };

  const removeCustomValue = (value: string) => {
    setCustomValues(customValues.filter((v) => v !== value));
  };

  const generateVariants = () => {
    if (attributes.length === 0) {
      setError("Please add at least one attribute");
      return;
    }

    // Generate all combinations
    const combinations: Record<string, string>[] = [];
    const generate = (current: Record<string, string>, index: number) => {
      if (index === attributes.length) {
        combinations.push({ ...current });
        return;
      }
      const attr = attributes[index];
      for (const value of attr.values) {
        current[attr.name] = value;
        generate(current, index + 1);
      }
    };
    generate({}, 0);

    if (combinations.length > 100) {
      setError(
        "Too many variants! Maximum 100 combinations allowed. Please reduce attribute values.",
      );
      return;
    }

    // Create variant previews
    const variantPreviews: VariantPreview[] = combinations.map((attrs, index) => {
      const variantName = Object.values(attrs).join(" / ");
      const skuSuffix = Object.values(attrs)
        .map((v) => v.substring(0, 3).toUpperCase())
        .join("-");

      return {
        name: `${productName} - ${variantName}`,
        sku: `${productSku}-${skuSuffix}`,
        attributes: attrs,
        price: basePrice,
        stock: 0,
        isDefault: index === 0, // First variant is default
      };
    });

    setVariants(variantPreviews);
    setStep(2);
    setError(null);
  };

  const updateVariant = (
    index: number,
    field: keyof VariantPreview,
    value: VariantPreview[keyof VariantPreview],
  ) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], [field]: value };
    setVariants(updated);
  };

  const setDefaultVariant = (index: number) => {
    const updated = variants.map((v, i) => ({ ...v, isDefault: i === index }));
    setVariants(updated);
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError(null);

    try {
      // Create all variants
      const createPromises = variants.map((variant) =>
        createProductVariant({
          productId,
          name: variant.name,
          sku: variant.sku,
          attributes: variant.attributes,
          price: variant.price,
          stockQuantity: variant.stock,
          isActive: true,
        }),
      );

      const results = await Promise.all(createPromises);

      // Check if any failed
      const failed = results.filter((r) => !r.success);
      if (failed.length > 0) {
        const errorMessage = failed[0].message || "Failed to create some variants";
        if (errorMessage.includes("SKU already exists") || errorMessage.includes("this SKU")) {
          throw new Error(
            "Some variants with these SKUs already exist. Please delete existing variants first or modify the SKU prefix.",
          );
        }
        throw new Error(errorMessage);
      }

      // Set default variant
      const defaultVariantIndex = variants.findIndex((v) => v.isDefault);
      if (defaultVariantIndex !== -1 && results[defaultVariantIndex].data) {
        const defaultResult = await setDefaultVariantAction(
          productId,
          results[defaultVariantIndex].data.id,
        );
        if (!defaultResult.success) {
          throw new Error("Failed to set default variant");
        }
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create variants");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-ibd-navy to-ibd-dark text-white px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-2xl">Variant Wizard</h2>
              <p className="font-body text-sm opacity-90 mt-1">
                Step {step} of 3:{" "}
                {step === 1 ? "Configure" : step === 2 ? "Preview & Edit" : "Confirm"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="h-1 bg-gray-200">
            <motion.div
              className="h-full bg-ibd-navy"
              initial={{ width: "0%" }}
              animate={{ width: `${(step / 3) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-600 font-body text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-body font-bold text-lg mb-3">What varies in this product?</h3>
                  <p className="font-body text-sm text-gray-600 mb-4">
                    Select preset attributes or create custom ones
                  </p>

                  {/* Preset Buttons */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {Object.entries(PRESET_ATTRIBUTES).map(([name, values]) => (
                      <button
                        key={name}
                        onClick={() => addPresetAttribute(name, values)}
                        disabled={attributes.some((attr) => attr.name === name)}
                        className={`p-4 rounded-xl border-2 font-body font-bold text-sm transition-all ${
                          attributes.some((attr) => attr.name === name)
                            ? "border-green-500 bg-green-50 text-green-700"
                            : "border-gray-200 hover:border-ibd-navy hover:bg-ibd-navy/5"
                        }`}
                      >
                        {attributes.some((attr) => attr.name === name) ? "✓ " : ""}
                        {name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Attribute Form */}
                <div className="border-t pt-6">
                  <h4 className="font-body font-bold mb-3">Or create a custom attribute</h4>
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="variantwizardmodal-attribute-name-e-g-thickness-finish"
                        className="block font-body text-sm font-bold mb-1"
                      >
                        Attribute Name (e.g., "Thickness", "Finish")
                      </label>
                      <input
                        id="variantwizardmodal-attribute-name-e-g-thickness-finish"
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                        placeholder="Enter attribute name"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="variantwizardmodal-add-values"
                        className="block font-body text-sm font-bold mb-1"
                      >
                        Add Values
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="variantwizardmodal-add-values"
                          type="text"
                          value={customValue}
                          onChange={(e) => setCustomValue(e.target.value)}
                          onKeyPress={(e) =>
                            e.key === "Enter" && (e.preventDefault(), addCustomValue())
                          }
                          className="flex-1 px-4 py-2 border border-gray-200 rounded-lg font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                          placeholder="Enter value and press Add"
                        />
                        <button
                          type="button"
                          onClick={addCustomValue}
                          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg font-body font-bold text-sm transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      {customValues.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {customValues.map((value) => (
                            <span
                              key={value}
                              className="inline-flex items-center gap-1 bg-gray-100 px-3 py-1 rounded-full font-body text-sm"
                            >
                              {value}
                              <button
                                onClick={() => removeCustomValue(value)}
                                className="text-gray-500 hover:text-red-500"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={addCustomAttribute}
                      disabled={!customName.trim() || customValues.length === 0}
                      className="px-4 py-2 bg-ibd-navy text-white rounded-lg font-body font-bold text-sm hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Add Custom Attribute
                    </button>
                  </div>
                </div>

                {/* Selected Attributes */}
                {attributes.length > 0 && (
                  <div className="border-t pt-6">
                    <h4 className="font-body font-bold mb-3">
                      Selected Attributes ({attributes.length})
                    </h4>
                    <div className="space-y-3">
                      {attributes.map((attr) => (
                        <div
                          key={attr.name}
                          className="p-4 bg-gray-50 rounded-xl border border-gray-200"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <span className="font-body font-bold">{attr.name}</span>
                            <button
                              onClick={() => removeAttribute(attr.name)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {attr.values.map((value) => (
                              <span
                                key={value}
                                className="bg-white px-3 py-1 rounded-full font-body text-sm border border-gray-200"
                              >
                                {value}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg font-body text-sm text-blue-700">
                      ℹ️ This will generate{" "}
                      <strong>
                        {attributes.reduce((total, attr) => total * attr.values.length, 1)} variants
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-body font-bold text-lg">Preview & Edit Variants</h3>
                    <p className="font-body text-sm text-gray-600">
                      {variants.length} variants will be created. Edit prices and stock levels.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="px-4 py-3 text-left font-body font-bold text-sm">Default</th>
                        <th className="px-4 py-3 text-left font-body font-bold text-sm">Variant</th>
                        <th className="px-4 py-3 text-left font-body font-bold text-sm">SKU</th>
                        <th className="px-4 py-3 text-left font-body font-bold text-sm">
                          Price (Rs.)
                        </th>
                        <th className="px-4 py-3 text-left font-body font-bold text-sm">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {variants.map((variant, index) => (
                        <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <input
                              type="radio"
                              name="defaultVariant"
                              checked={variant.isDefault}
                              onChange={() => setDefaultVariant(index)}
                              className="w-4 h-4 text-ibd-navy"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-body text-sm font-bold">
                              {Object.values(variant.attributes).join(" / ")}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {Object.entries(variant.attributes).map(([key, value]) => (
                                <span
                                  key={key}
                                  className="text-xs bg-gray-100 px-2 py-0.5 rounded font-body text-gray-600"
                                >
                                  {key}: {value}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={variant.sku}
                              onChange={(e) => updateVariant(index, "sku", e.target.value)}
                              className="w-full px-2 py-1 border border-gray-200 rounded font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              step="0.01"
                              value={variant.price}
                              onChange={(e) =>
                                updateVariant(index, "price", parseFloat(e.target.value) || 0)
                              }
                              className="w-24 px-2 py-1 border border-gray-200 rounded font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              value={variant.stock}
                              onChange={(e) =>
                                updateVariant(index, "stock", parseInt(e.target.value) || 0)
                              }
                              className="w-20 px-2 py-1 border border-gray-200 rounded font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg font-body text-sm text-yellow-700">
                  ⚠️ Make sure to set stock levels before publishing. Variants with 0 stock will
                  appear as "Out of Stock" to customers.
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg
                      className="w-8 h-8 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <h3 className="font-body font-bold text-xl mb-2">Ready to Create Variants</h3>
                  <p className="font-body text-gray-600">
                    {variants.length} variants will be created and activated
                  </p>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="font-body text-sm text-gray-600">Total Variants:</span>
                      <div className="font-body font-bold text-2xl text-ibd-navy">
                        {variants.length}
                      </div>
                    </div>
                    <div>
                      <span className="font-body text-sm text-gray-600">Default Variant:</span>
                      <div className="font-body font-bold">
                        {Object.values(variants.find((v) => v.isDefault)?.attributes || {}).join(
                          " / ",
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <span className="font-body text-sm text-gray-600 block mb-2">Attributes:</span>
                    <div className="flex flex-wrap gap-2">
                      {attributes.map((attr) => (
                        <span
                          key={attr.name}
                          className="bg-white px-3 py-2 rounded-lg font-body text-sm border border-gray-200"
                        >
                          <strong>{attr.name}:</strong> {attr.values.join(", ")}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg font-body text-sm text-blue-700">
                  ℹ️ After creation, you can manage individual variants, add images, and adjust
                  settings from the variants table below.
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t px-6 py-4 flex items-center justify-between bg-gray-50">
            <button
              onClick={() => {
                if (step === 1) {
                  onClose();
                } else {
                  setStep(step - 1);
                  setError(null);
                }
              }}
              disabled={saving}
              className="px-4 py-2 border border-gray-200 rounded-lg font-body font-bold text-sm hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              {step === 1 ? "Cancel" : "Back"}
            </button>

            <button
              onClick={() => {
                if (step === 1) {
                  generateVariants();
                } else if (step === 2) {
                  setStep(3);
                  setError(null);
                } else {
                  handleSubmit();
                }
              }}
              disabled={saving || (step === 1 && attributes.length === 0)}
              className="px-6 py-2 bg-ibd-navy text-white rounded-lg font-body font-bold text-sm hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Creating..." : step === 3 ? "Create Variants" : "Next"}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
