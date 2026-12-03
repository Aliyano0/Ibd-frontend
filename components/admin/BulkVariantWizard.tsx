"use client";

import { thrownFields } from "@/lib/errors";
import type { BulkVariantInput } from "@/types/api";
import { formatRs } from "@/lib/shipping";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ChevronLeft, ChevronRight, Plus, Trash2, AlertCircle } from "lucide-react";

interface BulkVariantWizardProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  onGenerate: (variants: BulkVariantInput[]) => Promise<void>;
}

interface AttributeDefinition {
  name: string;
  label: string;
  enabled: boolean;
  values: string[];
  isCommon?: boolean; // Fixed value applied to all variants
  commonValue?: string;
}

const AVAILABLE_ATTRIBUTES = [
  { name: "size", label: "Size", common: false },
  { name: "color", label: "Color", common: false },
  { name: "pageCount", label: "Page Count", common: false },
  { name: "bindingType", label: "Binding Type", common: true },
  { name: "paperQuality", label: "Paper Quality", common: true },
  { name: "material", label: "Material", common: true },
];

export default function BulkVariantWizard({ isOpen, onClose, onGenerate }: BulkVariantWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [attributes, setAttributes] = useState<Record<string, AttributeDefinition>>(
    Object.fromEntries(
      AVAILABLE_ATTRIBUTES.map((attr) => [
        attr.name,
        {
          name: attr.name,
          label: attr.label,
          enabled: false,
          values: [],
          isCommon: attr.common,
          commonValue: "",
        },
      ]),
    ),
  );
  const [basePrice, setBasePrice] = useState<number>(0);
  const [baseOriginalPrice, setBaseOriginalPrice] = useState<number>(0);
  const [stockPerVariant, setStockPerVariant] = useState<number>(50);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Calculate total variants that will be created
  const variantCount = useMemo(() => {
    const varyingAttrs = Object.values(attributes).filter(
      (attr) => attr.enabled && !attr.isCommon && attr.values.length > 0,
    );
    if (varyingAttrs.length === 0) return 0;
    return varyingAttrs.reduce((total, attr) => total * attr.values.length, 1);
  }, [attributes]);

  // Generate preview of variants
  const variantPreviews = useMemo(() => {
    const varyingAttrs = Object.values(attributes).filter(
      (attr) => attr.enabled && !attr.isCommon && attr.values.length > 0,
    );
    const commonAttrs = Object.values(attributes).filter(
      (attr) => attr.enabled && attr.isCommon && attr.commonValue,
    );

    if (varyingAttrs.length === 0) return [];

    // Generate cartesian product
    const generateCombinations = (attrs: AttributeDefinition[]): Record<string, string>[] => {
      if (attrs.length === 0) return [{}];
      const [first, ...rest] = attrs;
      const restCombinations = generateCombinations(rest);
      const combinations: Record<string, string>[] = [];

      for (const value of first.values) {
        for (const restCombo of restCombinations) {
          combinations.push({ [first.name]: value, ...restCombo });
        }
      }
      return combinations;
    };

    const combinations = generateCombinations(varyingAttrs);

    // Add common attributes to each combination
    return combinations.map((combo) => {
      const allAttrs = { ...combo };
      commonAttrs.forEach((attr) => {
        allAttrs[attr.name] = attr.commonValue!;
      });

      // Generate variant name
      const name = Object.values(allAttrs).join(" ");

      // Generate SKU (simplified)
      const sku = Object.values(allAttrs)
        .map((value) => value.substring(0, 3).toUpperCase())
        .join("-");

      return {
        name,
        sku,
        price: basePrice,
        originalPrice: baseOriginalPrice > 0 ? baseOriginalPrice : undefined,
        stockQuantity: stockPerVariant,
        attributes: allAttrs,
      };
    });
  }, [attributes, basePrice, baseOriginalPrice, stockPerVariant]);

  const handleAttributeToggle = (attrName: string) => {
    setAttributes((prev) => ({
      ...prev,
      [attrName]: { ...prev[attrName], enabled: !prev[attrName].enabled },
    }));
  };

  const handleAddValue = (attrName: string, value: string) => {
    if (!value.trim()) return;
    setAttributes((prev) => ({
      ...prev,
      [attrName]: {
        ...prev[attrName],
        values: [...prev[attrName].values, value.trim()],
      },
    }));
  };

  const handleRemoveValue = (attrName: string, index: number) => {
    setAttributes((prev) => ({
      ...prev,
      [attrName]: {
        ...prev[attrName],
        values: prev[attrName].values.filter((_, i) => i !== index),
      },
    }));
  };

  const handleCommonValueChange = (attrName: string, value: string) => {
    setAttributes((prev) => ({
      ...prev,
      [attrName]: { ...prev[attrName], commonValue: value },
    }));
  };

  const canProceedToStep2 = () => {
    return Object.values(attributes).some((attr) => attr.enabled && !attr.isCommon);
  };

  const canProceedToStep3 = () => {
    const enabledVarying = Object.values(attributes).filter(
      (attr) => attr.enabled && !attr.isCommon,
    );
    return enabledVarying.every((attr) => attr.values.length > 0);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);

    try {
      await onGenerate(variantPreviews);
      onClose();
    } catch (err) {
      setError(thrownFields(err).message || "Failed to generate variants");
    } finally {
      setGenerating(false);
    }
  };

  const handleClose = () => {
    if (!generating) {
      setCurrentStep(1);
      setAttributes(
        Object.fromEntries(
          AVAILABLE_ATTRIBUTES.map((attr) => [
            attr.name,
            {
              name: attr.name,
              label: attr.label,
              enabled: false,
              values: [],
              isCommon: attr.common,
              commonValue: "",
            },
          ]),
        ),
      );
      setBasePrice(0);
      setStockPerVariant(50);
      setError(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Bulk Variant Generator</h2>
              <p className="text-sm text-gray-500">Step {currentStep} of 4</p>
            </div>
            <button
              onClick={handleClose}
              disabled={generating}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`flex-1 h-2 rounded-full transition-colors ${
                    step <= currentStep ? "bg-ibd-navy" : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {/* Step 1: Select Attributes */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Which attributes vary for variants?
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Select the attributes that will have different values across variants
                  </p>
                </div>

                <div className="space-y-2">
                  {AVAILABLE_ATTRIBUTES.filter((attr) => !attr.common).map((attr) => (
                    <label
                      key={attr.name}
                      className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={attributes[attr.name].enabled}
                        onChange={() => handleAttributeToggle(attr.name)}
                        className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
                      />
                      <span className="text-sm font-medium text-gray-900">{attr.label}</span>
                    </label>
                  ))}
                </div>

                {!canProceedToStep2() && (
                  <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-yellow-800">
                      Please select at least one varying attribute to continue
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Define Values */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Define values for each attribute
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Add all possible values for selected attributes
                  </p>
                </div>

                {Object.values(attributes)
                  .filter((attr) => attr.enabled && !attr.isCommon)
                  .map((attr) => (
                    <AttributeValueEditor
                      key={attr.name}
                      attribute={attr}
                      onAddValue={handleAddValue}
                      onRemoveValue={handleRemoveValue}
                    />
                  ))}

                {!canProceedToStep3() && (
                  <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-yellow-800">
                      Please add at least one value for each selected attribute
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Common Values */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Set common values</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    These values will apply to all generated variants
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="bulkvariantwizard-base-price-rs"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Base Price (Rs.)
                    </label>
                    <input
                      id="bulkvariantwizard-base-price-rs"
                      type="number"
                      value={basePrice}
                      onChange={(e) => setBasePrice(Number(e.target.value))}
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ibd-navy focus:border-transparent"
                      placeholder="250.00"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bulkvariantwizard-original-price-rs"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Original Price (Rs.){" "}
                      <span className="text-gray-500 text-xs">
                        (optional, for discount display)
                      </span>
                    </label>
                    <input
                      id="bulkvariantwizard-original-price-rs"
                      type="number"
                      value={baseOriginalPrice}
                      onChange={(e) => setBaseOriginalPrice(Number(e.target.value))}
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ibd-navy focus:border-transparent"
                      placeholder="300.00"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bulkvariantwizard-stock-quantity-per-variant"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Stock Quantity (per variant)
                    </label>
                    <input
                      id="bulkvariantwizard-stock-quantity-per-variant"
                      type="number"
                      value={stockPerVariant}
                      onChange={(e) => setStockPerVariant(Number(e.target.value))}
                      min="0"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ibd-navy focus:border-transparent"
                      placeholder="50"
                    />
                  </div>

                  {AVAILABLE_ATTRIBUTES.filter((attr) => attr.common).map((attr) => (
                    <label key={attr.name} className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={attributes[attr.name].enabled}
                        onChange={() => handleAttributeToggle(attr.name)}
                        className="w-4 h-4"
                      />
                      <div className="flex-1">
                        <span className="block text-sm font-medium text-gray-700 mb-1">
                          {attr.label}
                        </span>
                        {attributes[attr.name].enabled && (
                          <input
                            type="text"
                            value={attributes[attr.name].commonValue}
                            onChange={(e) => handleCommonValueChange(attr.name, e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ibd-navy"
                            placeholder={`Enter ${attr.label.toLowerCase()}`}
                          />
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Review & Generate */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Review and generate</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Will create <strong>{variantCount} variants</strong>
                  </p>
                </div>

                <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg">
                  {variantPreviews.slice(0, 10).map((variant, index) => (
                    <div key={index} className="px-4 py-3 border-b border-gray-100 last:border-b-0">
                      <div className="font-medium text-sm text-gray-900">{variant.name}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        SKU: {variant.sku} • {formatRs(variant.price)} • Stock:{" "}
                        {variant.stockQuantity}
                      </div>
                    </div>
                  ))}
                  {variantCount > 10 && (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center bg-gray-50">
                      ... and {variantCount - 10} more variants
                    </div>
                  )}
                </div>

                {error && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <button
              onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
              disabled={currentStep === 1 || generating}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>

            <div className="flex items-center gap-3">
              <button
                onClick={handleClose}
                disabled={generating}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>

              {currentStep < 4 ? (
                <button
                  onClick={() => setCurrentStep((prev) => prev + 1)}
                  disabled={
                    (currentStep === 1 && !canProceedToStep2()) ||
                    (currentStep === 2 && !canProceedToStep3())
                  }
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-ibd-navy hover:bg-ibd-dark rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleGenerate}
                  disabled={generating || variantCount === 0}
                  className="px-6 py-2 text-sm font-medium text-white bg-ibd-navy hover:bg-ibd-dark rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generating ? "Generating..." : `Generate ${variantCount} Variants`}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

// Attribute Value Editor Component
function AttributeValueEditor({
  attribute,
  onAddValue,
  onRemoveValue,
}: {
  attribute: AttributeDefinition;
  onAddValue: (attrName: string, value: string) => void;
  onRemoveValue: (attrName: string, index: number) => void;
}) {
  const [inputValue, setInputValue] = useState("");

  const handleAdd = () => {
    if (inputValue.trim()) {
      onAddValue(attribute.name, inputValue);
      setInputValue("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <h4 className="text-sm font-semibold text-gray-900 mb-3">{attribute.label}</h4>

      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={`Add ${attribute.label.toLowerCase()} value`}
          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-ibd-navy focus:border-transparent"
        />
        <button
          onClick={handleAdd}
          className="px-4 py-2 text-sm font-medium text-white bg-ibd-navy hover:bg-ibd-dark rounded-lg transition-colors flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      {attribute.values.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attribute.values.map((value, index) => (
            <div
              key={index}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-lg text-sm"
            >
              <span className="text-gray-700">{value}</span>
              <button
                onClick={() => onRemoveValue(attribute.name, index)}
                className="text-gray-500 hover:text-red-600 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {attribute.values.length === 0 && (
        <p className="text-xs text-gray-500 italic">No values added yet</p>
      )}
    </div>
  );
}
