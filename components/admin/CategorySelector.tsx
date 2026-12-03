"use client";

import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { useState } from "react";
import type { Category } from "@/types/api";

interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

interface CategorySelectorProps {
  categories: CategoryWithChildren[];
  selectedIds: string[];
  onToggle: (categoryId: string) => void;
  loading?: boolean;
  error?: string | null;
}

export default function CategorySelector({
  categories,
  selectedIds,
  onToggle,
  loading = false,
  error = null,
}: CategorySelectorProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const toggleExpand = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const renderCategory = (cat: CategoryWithChildren, depth = 0) => {
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = expandedCategories.has(cat.id);
    const isChecked = selectedIds.includes(cat.id);

    return (
      <div key={cat.id} className="mb-1">
        <div
          className="flex min-h-11 items-center gap-2 px-3 rounded-lg hover:bg-gray-50 transition-colors"
          style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
        >
          {/* Expand/Collapse button for parents */}
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpand(cat.id)}
              aria-label={isExpanded ? `Collapse ${cat.name}` : `Expand ${cat.name}`}
              aria-expanded={isExpanded}
              className="flex-shrink-0 w-8 h-8 -m-1.5 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
            >
              <svg
                className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                />
              </svg>
            </button>
          ) : (
            <div className="w-5 flex-shrink-0" />
          )}

          {/* Checkbox */}
          <label className="flex items-center gap-3 cursor-pointer group flex-1 min-w-0 self-stretch">
            <input
              type="checkbox"
              checked={isChecked}
              onChange={() => onToggle(cat.id)}
              className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20 cursor-pointer"
            />
            <span className="font-body text-sm text-ibd-dark select-none truncate">{cat.name}</span>
            {!cat.isActive && <span className="text-xs text-gray-400 font-body">(Inactive)</span>}
          </label>
        </div>

        {/* Render children if expanded */}
        {hasChildren && isExpanded && (
          <div className="mt-0.5">
            {cat
              .children!.filter((c) => c.isActive)
              .map((child) => renderCategory(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <SkeletonRegion label="Loading categories" className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 rounded-lg bg-gray-100" />
        ))}
      </SkeletonRegion>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
        <p className="font-body text-sm text-red-600">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg font-body text-sm hover:bg-red-700 transition-colors"
        >
          Reload Page
        </button>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="font-body text-sm text-gray-500">No categories available</p>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-xl p-3 max-h-96 overflow-y-auto">
      <div className="space-y-0.5">
        {categories.filter((c) => c.isActive).map((cat) => renderCategory(cat))}
      </div>

      {selectedIds.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="font-body text-xs text-gray-500">
            {selectedIds.length} {selectedIds.length === 1 ? "category" : "categories"} selected
          </p>
        </div>
      )}
    </div>
  );
}
