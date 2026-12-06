"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Edit2, Trash2, GripVertical } from "lucide-react";
import {
  CategoryNameEditor,
  CategoryRowIcon,
  ExpandToggle,
  type CategoryWithChildren,
} from "@/components/admin/category-tree/CategoryTreeParts";

interface SortableCategoryProps {
  id: string;
  category: CategoryWithChildren;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
  isEditing: boolean;
  isDragging?: boolean;
  editValue: string;
  saving: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onToggleExpand: (categoryId: string) => void;
  onStartEdit: (category: CategoryWithChildren) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onDelete: (categoryId: string) => void;
  onEditValueChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}

export function SortableCategory({
  id,
  category,
  depth,
  hasChildren,
  isExpanded,
  isEditing,
  editValue,
  saving,
  inputRef,
  onToggleExpand,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onEditValueChange,
  onKeyDown,
}: SortableCategoryProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className={`mb-1 ${isSortableDragging ? "z-50" : ""}`}>
      <div
        className="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors group"
        style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
      >
        {/* Drag Handle */}
        <button
          type="button"
          className="flex-shrink-0 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 transition-colors touch-none"
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <ExpandToggle
          hasChildren={hasChildren}
          isExpanded={isExpanded}
          onToggle={() => onToggleExpand(category.id)}
        />

        <CategoryRowIcon />

        {/* Category name (editable or static) */}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          {isEditing ? (
            <CategoryNameEditor
              inputRef={inputRef}
              value={editValue}
              saving={saving}
              onChange={onEditValueChange}
              onKeyDown={onKeyDown}
              onSave={onSaveEdit}
              onCancel={onCancelEdit}
            />
          ) : (
            <>
              <button
                onClick={() => onStartEdit(category)}
                className="text-sm font-medium text-gray-900 hover:text-ibd-navy transition-colors text-left truncate"
              >
                {category.name}
              </button>
              {!category.isActive && (
                <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">
                  Inactive
                </span>
              )}
              {hasChildren && (
                <span className="text-xs text-gray-500">
                  ({category.children!.length} {category.children!.length === 1 ? "item" : "items"})
                </span>
              )}
            </>
          )}
        </div>

        {/* Action buttons (visible on hover) */}
        {!isEditing && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onStartEdit(category)}
              className="flex h-9 w-9 items-center justify-center text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded transition-colors"
              aria-label="Edit category"
              title="Edit"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(category.id)}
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
  );
}
