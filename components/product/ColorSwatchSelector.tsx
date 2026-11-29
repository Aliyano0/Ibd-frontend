"use client";

import { motion } from "motion/react";

interface ColorSwatchSelectorProps {
  colors: string[];
  selectedColor: string;
  onColorSelect: (color: string) => void;
  disabled?: boolean;
  /** Individual colors that have no in-stock variant for the currently-selected attributes */
  disabledValues?: string[];
}

// Color mapping for common color names to hex values
const colorHexMap: Record<string, string> = {
  red: "#EF4444",
  blue: "#3B82F6",
  green: "#10B981",
  yellow: "#F59E0B",
  purple: "#8B5CF6",
  pink: "#EC4899",
  orange: "#F97316",
  black: "#1F2937",
  white: "#F9FAFB",
  gray: "#6B7280",
  grey: "#6B7280",
  brown: "#92400E",
  navy: "#1E3A8A",
  teal: "#14B8A6",
  indigo: "#4F46E5",
  cyan: "#06B6D4",
  lime: "#84CC16",
  emerald: "#059669",
  rose: "#F43F5E",
  amber: "#F59E0B",
  violet: "#7C3AED",
  fuchsia: "#C026D3",
  sky: "#0EA5E9",
  slate: "#475569",
};

// Get hex color from color name
function getColorHex(colorName: string): string {
  const normalized = colorName.toLowerCase().trim();
  return colorHexMap[normalized] || "#9CA3AF"; // Default to gray if not found
}

export default function ColorSwatchSelector({
  colors,
  selectedColor,
  onColorSelect,
  disabled = false,
  disabledValues = [],
}: ColorSwatchSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {colors.map((color) => {
        const isSelected = selectedColor === color;
        const isDisabled = disabled || disabledValues.includes(color);
        const hexColor = getColorHex(color);
        const isLightColor = ["white", "yellow", "lime", "cyan"].includes(color.toLowerCase());

        return (
          <motion.button
            key={color}
            type="button"
            onClick={() => !isDisabled && onColorSelect(color)}
            disabled={isDisabled}
            whileHover={!isDisabled ? { scale: 1.1 } : {}}
            whileTap={!isDisabled ? { scale: 0.95 } : {}}
            className={`
              relative w-10 h-10 rounded-full transition-all
              ${isSelected ? "ring-2 ring-ibd-navy ring-offset-2" : ""}
              ${isDisabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:shadow-md"}
              ${isLightColor ? "border border-gray-300" : ""}
            `}
            style={{ backgroundColor: hexColor }}
            title={color}
            aria-label={`Select ${color} color`}
            aria-disabled={isDisabled}
            aria-pressed={isSelected}
          >
            {/* Checkmark for selected color */}
            {isSelected && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className={`
                  absolute inset-0 flex items-center justify-center
                  ${isLightColor ? "text-gray-700" : "text-white"}
                `}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </motion.div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
