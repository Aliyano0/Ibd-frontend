"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, Edit2, Trash2, Check, X, GripVertical } from "lucide-react";
import type { Category } from "@/types/api";

interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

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
  isDragging,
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
    <div
      ref={setNodeRef}
      style={style}
      className={`mb-1 ${isSortableDragging ? "z-50" : ""}`}
    >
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

        {/* Expand/Collapse button */}
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggleExpand(category.id)}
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
                onChange={(e) => onEditValueChange(e.target.value)}
                onKeyDown={onKeyDown}
                disabled={saving}
                className="flex-1 px-2 py-1 text-sm border border-ibd-navy rounded focus:ring-2 focus:ring-ibd-navy/20 focus:outline-none disabled:opacity-50"
                placeholder="Category name"
              />
              <button
                onClick={onSaveEdit}
                disabled={saving || !editValue.trim()}
                className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
                aria-label="Save"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={onCancelEdit}
                disabled={saving}
                className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                aria-label="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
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
