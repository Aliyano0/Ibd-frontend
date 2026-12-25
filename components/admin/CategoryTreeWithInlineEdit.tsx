"use client";

import { Edit2, ImageIcon, Trash2 } from "lucide-react";
import type { Category } from "@/types/api";
import { useCategoryTree } from "@/hooks/useCategoryTree";
import {
  CategoryNameEditor,
  CategoryRowIcon,
  CategoryTreeEmpty,
  CategoryTreeSkeleton,
  ExpandedChildren,
  ExpandToggle,
  type CategoryWithChildren,
} from "@/components/admin/category-tree/CategoryTreeParts";

interface CategoryTreeWithInlineEditProps {
  categories: CategoryWithChildren[];
  onUpdate: (categoryId: string, newName: string) => Promise<void>;
  onDelete: (categoryId: string) => void;
  /** Opens the form with the name and the description. */
  onEdit?: (category: Category) => void;
  /** Opens the photo editor for a category (homepage quick-category tile). */
  onEditPhoto?: (category: Category) => void;
  loading?: boolean;
}

export default function CategoryTreeWithInlineEdit({
  categories,
  onUpdate,
  onDelete,
  onEdit,
  onEditPhoto,
  loading = false,
}: CategoryTreeWithInlineEditProps) {
  const {
    expandedCategories,
    editingCategoryId,
    editValue,
    setEditValue,
    saving,
    inputRef,
    toggleExpand,
    startEditing,
    cancelEditing,
    saveEdit,
    handleKeyDown,
  } = useCategoryTree<CategoryWithChildren>(onUpdate);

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
            <ExpandToggle
              hasChildren={!!hasChildren}
              isExpanded={isExpanded}
              onToggle={() => toggleExpand(cat.id)}
            />

            <CategoryRowIcon />

            {/* Category name (editable or static) */}
            <div className="flex-1 min-w-0 flex items-center gap-2">
              {isEditing ? (
                <CategoryNameEditor
                  inputRef={inputRef}
                  value={editValue}
                  saving={saving}
                  onChange={setEditValue}
                  onKeyDown={handleKeyDown}
                  onSave={saveEdit}
                  onCancel={cancelEditing}
                />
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
              <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
                <button
                  onClick={() => (onEdit ? onEdit(cat) : startEditing(cat))}
                  className="flex h-9 w-9 items-center justify-center text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded transition-colors"
                  aria-label="Edit category"
                  title="Edit name and description"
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
          <ExpandedChildren>
            {cat.children!.map((child) => renderCategory(child, depth + 1))}
          </ExpandedChildren>
        )}
      </div>
    );
  };

  if (loading) return <CategoryTreeSkeleton />;

  if (categories.length === 0) return <CategoryTreeEmpty />;

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white">
      <div className="space-y-0.5">{categories.map((cat) => renderCategory(cat))}</div>
    </div>
  );
}
