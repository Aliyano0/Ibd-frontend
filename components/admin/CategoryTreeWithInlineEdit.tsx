"use client";

import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { ChevronDown, Edit2, ImageIcon, Trash2, Check, X } from "lucide-react";
import type { Category } from "@/types/api";

interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

interface CategoryTreeWithInlineEditProps {
  categories: CategoryWithChildren[];
  onUpdate: (categoryId: string, newName: string) => Promise<void>;
  onDelete: (categoryId: string) => void;
  /** Opens the photo editor for a category (homepage quick-category tile). */
  onEditPhoto?: (category: Category) => void;
  loading?: boolean;
}

export default function CategoryTreeWithInlineEdit({
  categories,
  onUpdate,
  onDelete,
  onEditPhoto,
  loading = false,
}: CategoryTreeWithInlineEditProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when editing starts
  useEffect(() => {
    if (editingCategoryId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingCategoryId]);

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

  const startEditing = (category: CategoryWithChildren) => {
    setEditingCategoryId(category.id);
    setEditValue(category.name);
  };

  const cancelEditing = () => {
    setEditingCategoryId(null);
    setEditValue("");
  };

  const saveEdit = async () => {
    if (!editingCategoryId || !editValue.trim() || saving) return;

    setSaving(true);
    try {
      await onUpdate(editingCategoryId, editValue.trim());
      setEditingCategoryId(null);
      setEditValue("");
    } catch (error) {
      console.error("Failed to update category:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveEdit();
    } else if (e.key === "Escape") {
      cancelEditing();
    }
  };

  const renderCategory = (cat: CategoryWithChildren, depth = 0) => {
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = expandedCategories.has(cat.id);
    const isEditing = editingCategoryId === cat.id;

    return (
      <div key={cat.id} className="mb-1">
        <div
          className="flex flex-col sm:flex-row sm:items-center gap-2 py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors group"
          style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
        >
          {/* Top row: Expand button + Icon + Category name */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {/* Expand/Collapse button */}
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(cat.id)}
                className="flex-shrink-0 w-8 h-8 -m-1.5 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
                aria-label={isExpanded ? "Collapse" : "Expand"}
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    isExpanded ? "rotate-0" : "-rotate-90"
                  }`}
                />
              </button>
            ) : (
              <div className="w-5 flex-shrink-0" />
            )}

            {/* Category folder icon */}
            <div className="flex-shrink-0 text-gray-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                />
              </svg>
            </div>

            {/* Category name (editable or static) */}
            <div className="flex-1 min-w-0 flex items-center gap-2">
              {isEditing ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    ref={inputRef}
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={saving}
                    className="flex-1 px-2 py-1 text-sm border border-ibd-navy rounded focus:ring-2 focus:ring-ibd-navy/20 focus:outline-none disabled:opacity-50"
                    placeholder="Category name"
                  />
                  <button
                    onClick={saveEdit}
                    disabled={saving || !editValue.trim()}
                    className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
                    aria-label="Save"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={cancelEditing}
                    disabled={saving}
                    className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                    aria-label="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => startEditing(cat)}
                  className="min-h-8 text-sm font-medium text-gray-900 hover:text-ibd-navy transition-colors text-left break-words line-clamp-2 sm:truncate"
                >
                  {cat.name}
                </button>
              )}
            </div>
          </div>

          {/* Bottom row on mobile, inline on desktop: Badges + Action buttons */}
          <div className="flex items-center gap-2 justify-between sm:justify-end flex-shrink-0">
            <div className="flex items-center gap-2">
              {!isEditing && !cat.isActive && (
                <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">
                  Inactive
                </span>
              )}
              {!isEditing && hasChildren && (
                <span className="text-xs text-gray-500">
                  ({cat.children!.length} {cat.children!.length === 1 ? "item" : "items"})
                </span>
              )}
            </div>

            {/* Action buttons (always visible on mobile, hover on desktop) */}
            {!isEditing && (
              <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => startEditing(cat)}
                  className="flex h-9 w-9 items-center justify-center text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded transition-colors"
                  aria-label="Edit category"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                {onEditPhoto && (
                  <button
                    onClick={() => onEditPhoto(cat)}
                    className="flex h-9 w-9 items-center justify-center text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded transition-colors"
                    aria-label={cat.imageUrl ? "Change category photo" : "Add category photo"}
                    title={cat.imageUrl ? "Change photo" : "Add photo"}
                  >
                    <ImageIcon className={`w-4 h-4 ${cat.imageUrl ? "text-ibd-navy" : ""}`} />
                  </button>
                )}
                <button
                  onClick={() => onDelete(cat.id)}
                  className="flex h-9 w-9 items-center justify-center text-gray-600 hover:bg-red-50 hover:text-red-600 rounded transition-colors"
                  aria-label="Delete category"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Render children if expanded */}
        {hasChildren && isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-0.5"
          >
            {cat.children!.map((child) => renderCategory(child, depth + 1))}
          </motion.div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <SkeletonRegion label="Loading categories" className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-lg bg-gray-100" />
        ))}
      </SkeletonRegion>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed border-gray-300 rounded-xl">
        <svg
          className="w-12 h-12 text-gray-400 mx-auto mb-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
        <p className="text-sm font-medium text-gray-900 mb-1">No categories yet</p>
        <p className="text-sm text-gray-500">Create your first category to get started</p>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white">
      <div className="space-y-0.5">{categories.map((cat) => renderCategory(cat))}</div>
    </div>
  );
}
