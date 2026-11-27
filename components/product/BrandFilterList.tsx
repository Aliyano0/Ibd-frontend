"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/SVGs";
import type { BrandOption } from "@/types/api";

/** How many show before "Show all" */
export const BRANDS_SHOWN = 8;

interface BrandFilterListProps {
  options: BrandOption[];
  /** Ticked slugs */
  selected: string[];
  onToggle: (slug: string) => void;
}

/** The checkboxes of the Brand or Publisher filter (spec 049 §4) */
export function BrandFilterList({ options, selected, onToggle }: BrandFilterListProps) {
  const [showAll, setShowAll] = useState(false);
  // A ticked choice is always visible, so it can be unticked
  const visible = showAll
    ? options
    : options.filter((option, index) => index < BRANDS_SHOWN || selected.includes(option.slug));
  const collapsible = options.length > BRANDS_SHOWN;

  return (
    <div className="space-y-1">
      {visible.map((option) => {
        const checked = selected.includes(option.slug);
        return (
          <label key={option.id} className="group flex min-h-8 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={checked}
              onChange={() => onToggle(option.slug)}
              aria-label={`${option.name} (${option.count})`}
            />
            <div
              aria-hidden="true"
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-ibd-navy peer-focus-visible:ring-offset-1 ${
                checked
                  ? "border-ibd-navy bg-ibd-navy"
                  : "border-gray-300 group-hover:border-ibd-navy"
              }`}
            >
              {checked && <CheckIcon className="h-3 w-3 text-white" />}
            </div>
            <span
              aria-hidden="true"
              className="min-w-0 flex-1 select-none truncate font-body text-sm text-gray-600 group-hover:text-ibd-dark"
            >
              {option.name}
            </span>
            <span aria-hidden="true" className="font-body text-xs tabular-nums text-gray-500">
              {option.count}
            </span>
          </label>
        );
      })}
      {collapsible && (
        <button
          type="button"
          onClick={() => setShowAll((open) => !open)}
          aria-expanded={showAll}
          className="min-h-8 font-body text-xs font-bold text-ibd-navy hover:underline"
        >
          {showAll ? "Show fewer" : `Show all (${options.length})`}
        </button>
      )}
    </div>
  );
}
