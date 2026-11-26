"use client";

import { motion } from "motion/react";

interface SizeTileSelectorProps {
  sizes: string[];
  selectedSize: string;
  onSizeSelect: (size: string) => void;
  disabled?: boolean;
  /** Individual sizes that have no in-stock variant for the currently-selected attributes */
  disabledValues?: string[];
}

export default function SizeTileSelector({
  sizes,
  selectedSize,
  onSizeSelect,
  disabled = false,
  disabledValues = [],
}: SizeTileSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {sizes.map((size) => {
        const isSelected = selectedSize === size;
        const isDisabled = disabled || disabledValues.includes(size);

        return (
          <motion.button
            key={size}
            type="button"
            onClick={() => !isDisabled && onSizeSelect(size)}
            disabled={isDisabled}
            whileHover={!isDisabled ? { scale: 1.05 } : {}}
            whileTap={!isDisabled ? { scale: 0.95 } : {}}
            className={`
              min-w-[3rem] px-4 py-2 rounded-md font-medium text-sm transition-all
              ${
                isSelected
                  ? "bg-ibd-navy text-white ring-2 ring-ibd-navy ring-offset-2"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-ibd-navy"
              }
              ${isDisabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
            `}
            title={`Select ${size} size`}
            aria-label={`Select ${size} size`}
            aria-disabled={isDisabled}
            aria-pressed={isSelected}
          >
            {size}
          </motion.button>
        );
      })}
    </div>
  );
}
