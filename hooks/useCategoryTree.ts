"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

/**
 * The state both admin category trees share (spec 058 F7): which parents are open, which category is being renamed,
 * the text being typed, and saving. The trees differ only in their rows and in drag and drop.
 *
 * `onUpdate` saves a new name. When it throws, the editor stays open so the admin can try again.
 */
export function useCategoryTree<Category extends { id: string; name: string }>(
  onUpdate: (categoryId: string, newName: string) => Promise<void>,
) {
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

  const startEditing = (category: Category) => {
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

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveEdit();
    } else if (e.key === "Escape") {
      cancelEditing();
    }
  };

  return {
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
  };
}
