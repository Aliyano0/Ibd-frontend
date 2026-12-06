"use client";

import type { ReactNode, RefObject } from "react";
import { motion } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import type { Category } from "@/types/api";

/**
 * The pieces the two admin category trees have in common (spec 058 F7). Each tree keeps its own row layout:
 * the inline-edit tree wraps on phones and has a photo button, the reorder tree has a drag handle.
 */

export interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

/** Five grey bars while the categories load */
export function CategoryTreeSkeleton() {
  return (
    <SkeletonRegion label="Loading categories" className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-12 rounded-lg bg-gray-100" />
      ))}
    </SkeletonRegion>
  );
}

/** Shown when there is no category at all */
export function CategoryTreeEmpty() {
  return (
    <div className="text-center py-12 border border-dashed border-gray-300 rounded-xl">
      <FolderIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" strokeWidth={2} />
      <p className="text-sm font-medium text-gray-900 mb-1">No categories yet</p>
      <p className="text-sm text-gray-500">Create your first category to get started</p>
    </div>
  );
}

/** The folder outline; the size and colour come from `className` */
function FolderIcon({ className, strokeWidth }: { className: string; strokeWidth: number }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={strokeWidth}
        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
      />
    </svg>
  );
}

/** The folder icon at the start of a row */
export function CategoryRowIcon() {
  return (
    <div className="flex-shrink-0 text-gray-400">
      <FolderIcon className="w-5 h-5" strokeWidth={2} />
    </div>
  );
}

/** The chevron that opens or closes a parent, or an empty spacer for a category without children */
export function ExpandToggle({
  hasChildren,
  isExpanded,
  onToggle,
}: {
  hasChildren: boolean;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  if (!hasChildren) return <div className="w-5 flex-shrink-0" />;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex-shrink-0 w-8 h-8 -m-1.5 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
      aria-label={isExpanded ? "Collapse" : "Expand"}
    >
      <ChevronDown
        className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-0" : "-rotate-90"}`}
      />
    </button>
  );
}

/** The rename field with its save and cancel buttons */
export function CategoryNameEditor({
  inputRef,
  value,
  saving,
  onChange,
  onKeyDown,
  onSave,
  onCancel,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  saving: boolean;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-1">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={saving}
        className="flex-1 px-2 py-1 text-sm border border-ibd-navy rounded focus:ring-2 focus:ring-ibd-navy/20 focus:outline-none disabled:opacity-50"
        placeholder="Category name"
      />
      <button
        onClick={onSave}
        disabled={saving || !value.trim()}
        className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
        aria-label="Save"
      >
        <Check className="w-4 h-4" />
      </button>
      <button
        onClick={onCancel}
        disabled={saving}
        className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
        aria-label="Cancel"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

/** The children of an open parent */
export function ExpandedChildren({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="mt-0.5"
    >
      {children}
    </motion.div>
  );
}
