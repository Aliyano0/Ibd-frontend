"use client";

import { useState } from "react";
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
import { GripVertical } from "lucide-react";
import { SortableCategory } from "./SortableCategory";
import { useCategoryTree } from "@/hooks/useCategoryTree";
import {
  CategoryTreeEmpty,
  CategoryTreeSkeleton,
  ExpandedChildren,
  type CategoryWithChildren,
} from "@/components/admin/category-tree/CategoryTreeParts";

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
  const [activeId, setActiveId] = useState<string | null>(null);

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
          <ExpandedChildren>
            {cat.children!.map((child) => renderCategory(child, depth + 1))}
          </ExpandedChildren>
        )}
      </div>
    );
  };

  const activeDragCategory = flatCategories.find((cat) => cat.id === activeId);

  if (loading) return <CategoryTreeSkeleton />;

  if (categories.length === 0) return <CategoryTreeEmpty />;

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
