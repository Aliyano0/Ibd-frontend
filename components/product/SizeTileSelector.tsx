"use client";

import { motion } from "motion/react";

interface SizeTileSelectorProps {
  sizes: string[];
  selectedSize: string;
  onSizeSelect: (size: string) => void;
  disabled?: boolean;
}

export default function SizeTileSelector({
  sizes,
  selectedSize,
  onSizeSelect,
  disabled = false
}: SizeTileSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {sizes.map((size) => {
        const isSelected = selectedSize === size;

        return (
          <motion.button
            key={size}
            type="button"
            onClick={() => !disabled && onSizeSelect(size)}
            disabled={disabled}
            whileHover={!disabled ? { scale: 1.05 } : {}}
            whileTap={!disabled ? { scale: 0.95 } : {}}
            className={`
              min-w-[3rem] px-4 py-2 rounded-md font-medium text-sm transition-all
              ${isSelected
                ? "bg-ibd-navy text-white ring-2 ring-ibd-navy ring-offset-2"
                : "bg-white text-gray-700 border border-gray-300 hover:border-ibd-navy"
              }
              ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
            `}
            title={`Select ${size} size`}
            aria-label={`Select ${size} size`}
            aria-pressed={isSelected}
          >
            {size}
          </motion.button>
        );
      })}
    </div>
  );
}
