"use client";

import { thrownFields } from "@/lib/errors";
import type { BulkVariantInput, ProductVariant } from "@/types/api";
import { getProductVariants } from "@/app/actions/variants";
import { buildVariantSkus, hasOptions, MAX_BULK_VARIANTS } from "@/lib/bulkVariants";
import { formatRs } from "@/lib/shipping";
import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ChevronLeft, ChevronRight, Plus, Trash2, AlertCircle } from "lucide-react";

interface BulkVariantWizardProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  /** Every generated SKU starts with it */
  productSku: string;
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

const emptyAttributes = (): Record<string, AttributeDefinition> =>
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
  );

export default function BulkVariantWizard({
  isOpen,
  onClose,
  productId,
  productSku,
  onGenerate,
}: BulkVariantWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [attributes, setAttributes] = useState(emptyAttributes);
  const [basePrice, setBasePrice] = useState<number>(0);
  const [baseOriginalPrice, setBaseOriginalPrice] = useState<number>(0);
  const [stockPerVariant, setStockPerVariant] = useState<number>(50);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // What the product already offers; null until it has been read
  const [existing, setExisting] = useState<ProductVariant[] | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let current = true;
    const failed = () => {
      if (current) setCheckFailed(true);
    };
    getProductVariants(productId, { admin: true }).then((response) => {
      if (!response.success || !response.data) return failed();
      if (current) setExisting(response.data.variants ?? []);
    }, failed);
    return () => {
      current = false;
      setExisting(null);
      setCheckFailed(false);
    };
  }, [isOpen, productId]);

  // The variants to create, and the combinations left out because the product has them
  const { variantPreviews, alreadyThere } = useMemo(() => {
    const varyingAttrs = Object.values(attributes).filter(
      (attr) => attr.enabled && !attr.isCommon && attr.values.length > 0,
    );
    const commonAttrs = Object.values(attributes).filter(
      (attr) => attr.enabled && attr.isCommon && attr.commonValue?.trim(),
    );

    if (varyingAttrs.length === 0) return { variantPreviews: [], alreadyThere: [] };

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
    const wanted = combinations.map((combo) => {
      const allAttrs = { ...combo };
      commonAttrs.forEach((attr) => {
        allAttrs[attr.name] = attr.commonValue!.trim();
      });
      return allAttrs;
    });
    const fresh = wanted.filter((options) => !hasOptions(existing ?? [], options));
    const skus = buildVariantSkus(
      productSku,
      fresh.map((options) => Object.values(options)),
      (existing ?? []).map((variant) => variant.sku),
    );

    return {
      variantPreviews: fresh.map((options, index) => ({
        name: Object.values(options).join(" "),
        sku: skus[index],
        price: basePrice,
        originalPrice: baseOriginalPrice > 0 ? baseOriginalPrice : undefined,
        stockQuantity: stockPerVariant,
        // The server wants the page count as a number
        attributes: Object.fromEntries(
          Object.entries(options).map(([name, value]) => [
            name,
            name === "pageCount" ? Number(value) : value,
          ]),
        ),
      })),
      alreadyThere: wanted
        .filter((options) => hasOptions(existing ?? [], options))
        .map((options) => Object.values(options).join(" ")),
    };
  }, [attributes, basePrice, baseOriginalPrice, stockPerVariant, productSku, existing]);

  const variantCount = variantPreviews.length;
  const variantWord = variantCount === 1 ? "variant" : "variants";
  const priceProblem = !(basePrice > 0)
    ? "Enter a base price above 0"
    : !Number.isInteger(stockPerVariant) || stockPerVariant < 0
      ? "Stock must be a whole number, 0 or more"
      : null;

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

  // Ready for the next run: reopening must not offer what was just created
  const reset = () => {
    setCurrentStep(1);
    setAttributes(emptyAttributes());
    setBasePrice(0);
    setBaseOriginalPrice(0);
    setStockPerVariant(50);
    setError(null);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);

    try {
      await onGenerate(variantPreviews);
      reset();
      onClose();
    } catch (err) {
      setError(thrownFields(err).message || "Failed to generate variants");
    } finally {
      setGenerating(false);
    }
  };

  const handleClose = () => {
    if (!generating) {
      reset();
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
                    {priceProblem && (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-yellow-800">
                        <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0" />
                        {priceProblem}
                      </p>
                    )}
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
                    Will create{" "}
                    <strong>
                      {variantCount} {variantWord}
                    </strong>
                  </p>
                </div>

                {existing === null && (
                  <p className="text-sm text-gray-600" role="status">
                    {checkFailed
                      ? "Could not check which variants this product already has. Close and try again."
                      : "Checking which variants this product already has…"}
                  </p>
                )}

                {alreadyThere.length > 0 && (
                  <p className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800 break-words">
                    Already on this product, will not be created again: {alreadyThere.join(", ")}
                  </p>
                )}

                {variantCount > MAX_BULK_VARIANTS && (
                  <p className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                    One run creates at most {MAX_BULK_VARIANTS} variants. Go back and use fewer
                    values.
                  </p>
                )}

                <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg">
                  {variantPreviews.slice(0, 10).map((variant, index) => (
                    <div key={index} className="px-4 py-3 border-b border-gray-100 last:border-b-0">
                      <div className="font-medium text-sm text-gray-900">{variant.name}</div>
                      <div className="text-xs text-gray-500 mt-1 break-words">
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
                    (currentStep === 2 && !canProceedToStep3()) ||
                    (currentStep === 3 && priceProblem !== null)
                  }
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-ibd-navy hover:bg-ibd-dark rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleGenerate}
                  disabled={
                    generating ||
                    existing === null ||
                    variantCount === 0 ||
                    variantCount > MAX_BULK_VARIANTS
                  }
                  className="px-6 py-2 text-sm font-medium text-white bg-ibd-navy hover:bg-ibd-dark rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generating
                    ? "Generating..."
                    : `Generate ${variantCount} ${variantCount === 1 ? "Variant" : "Variants"}`}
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
  const [problem, setProblem] = useState<string | null>(null);

  const handleAdd = () => {
    const value = inputValue.trim();
    if (!value) return;
    if (attribute.name === "pageCount" && !/^[1-9]\d*$/.test(value)) {
      setProblem("Page count must be a whole number, such as 100");
      return;
    }
    if (attribute.values.some((added) => added.toLowerCase() === value.toLowerCase())) {
      setProblem(`"${value}" is already added`);
    } else {
      onAddValue(attribute.name, value);
      setProblem(null);
    }
    setInputValue("");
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
          onChange={(e) => {
            setInputValue(e.target.value);
            setProblem(null);
          }}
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

      {problem && (
        <p className="text-xs text-red-600 mb-2" role="alert">
          {problem}
        </p>
      )}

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
