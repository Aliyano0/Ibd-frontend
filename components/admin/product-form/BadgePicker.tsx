"use client";

import { MAX_MANUAL_BADGES } from "@/lib/adminProductForm";

/** The manual badges a product can carry (spec 058 F6); the API adds automatic ones on its own. */
export const PRODUCT_BADGES = [
  { value: "SALE", label: "Sale", color: "bg-red-500" },
  { value: "HOT", label: "Hot", color: "bg-orange-500" },
  { value: "NEW", label: "New", color: "bg-green-500" },
  { value: "LIMITED", label: "Limited", color: "bg-purple-500" },
];

/**
 * The four badge buttons and the "N badges selected" line under them, shared by the create and the edit form.
 * The heading and the help text above stay with each page, which words them its own way.
 */
export function BadgePicker({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (badge: string) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {PRODUCT_BADGES.map((badge) => (
          <button
            key={badge.value}
            type="button"
            onClick={() => onToggle(badge.value)}
            disabled={!selected.includes(badge.value) && selected.length >= MAX_MANUAL_BADGES}
            className={`p-3 rounded-xl border-2 transition-all font-body text-sm font-bold flex items-center justify-center gap-2 ${
              selected.includes(badge.value)
                ? `${badge.color} text-white border-transparent`
                : "border-gray-200 text-gray-600 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${selected.includes(badge.value) ? "bg-white" : badge.color}`}
            />
            {badge.label}
          </button>
        ))}
      </div>

      {selected.length > 0 && (
        <p className="font-body text-xs text-gray-500 mt-3">
          {selected.length} {selected.length === 1 ? "badge" : "badges"} selected
          {selected.length >= MAX_MANUAL_BADGES && " (maximum reached)"}
        </p>
      )}
    </>
  );
}
