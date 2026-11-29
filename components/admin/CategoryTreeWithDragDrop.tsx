"use client";

import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { ChevronDown, Edit2, Trash2, Check, X, GripVertical } from "lucide-react";
import type { Category } from "@/types/api";
import { SortableCategory } from "./SortableCategory";

interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

interface CategoryTreeWithDragDropProps {
  categories: CategoryWithChildren[];
  onUpdate: (categoryId: string, newName: string) => Promise<void>;
  onDelete: (categoryId: string) => void;
  onReorder: (categoryId: string, newParentId: string | null, newOrder: number) => Promise<void>;
  loading?: boolean;
}

export default function CategoryTreeWithDragDrop({
  categories,
  onUpdate,
  onDelete,
  onReorder,
  loading = false,
}: CategoryTreeWithDragDropProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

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

  // Flatten categories for sortable context
  const flattenCategories = (cats: CategoryWithChildren[]): CategoryWithChildren[] => {
    return cats.reduce<CategoryWithChildren[]>((acc, cat) => {
      acc.push(cat);
      if (cat.children && cat.children.length > 0 && expandedCategories.has(cat.id)) {
        acc.push(...flattenCategories(cat.children));
      }
      return acc;
    }, []);
  };

  const flatCategories = flattenCategories(categories);
  const categoryIds = flatCategories.map((cat) => cat.id);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      setActiveId(null);
      return;
    }

    // Find the categories
    const activeCategory = flatCategories.find((cat) => cat.id === active.id);
    const overCategory = flatCategories.find((cat) => cat.id === over.id);

    if (!activeCategory || !overCategory) {
      setActiveId(null);
      return;
    }

    // Calculate new parent and order
    const overIndex = flatCategories.indexOf(overCategory);

    // For simplicity, we'll move the category to be a sibling of the target
    // In a more advanced implementation, you could detect drop zones for making it a child
    onReorder(activeCategory.id, overCategory.parentId || null, overIndex).catch((error) => {
      console.error("Failed to reorder category:", error);
    });

    setActiveId(null);
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const renderCategory = (cat: CategoryWithChildren, depth = 0) => {
    const hasChildren = !!(cat.children && cat.children.length > 0);
    const isExpanded = expandedCategories.has(cat.id);
    const isEditing = editingCategoryId === cat.id;
    const isDragging = activeId === cat.id;

    return (
      <div key={cat.id}>
        <SortableCategory
          id={cat.id}
          category={cat}
          depth={depth}
          hasChildren={hasChildren}
          isExpanded={isExpanded}
          isEditing={isEditing}
          isDragging={isDragging || false}
          editValue={editValue}
          saving={saving}
          inputRef={inputRef}
          onToggleExpand={toggleExpand}
          onStartEdit={startEditing}
          onCancelEdit={cancelEditing}
          onSaveEdit={saveEdit}
          onDelete={onDelete}
          onEditValueChange={setEditValue}
          onKeyDown={handleKeyDown}
        />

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

  const activeDragCategory = flatCategories.find((cat) => cat.id === activeId);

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
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="border border-gray-200 rounded-xl p-4 bg-white">
        <SortableContext items={categoryIds} strategy={verticalListSortingStrategy}>
          <div className="space-y-0.5">{categories.map((cat) => renderCategory(cat))}</div>
        </SortableContext>
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {activeDragCategory ? (
          <div className="bg-white border-2 border-ibd-navy rounded-lg shadow-xl p-3 opacity-90">
            <div className="flex items-center gap-2">
              <GripVertical className="w-4 h-4 text-gray-400" />
              <svg
                className="w-5 h-5 text-gray-400"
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
              <span className="text-sm font-medium text-gray-900">{activeDragCategory.name}</span>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
