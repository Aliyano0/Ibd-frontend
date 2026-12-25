"use client";

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { thrownFields } from "@/lib/errors";
import { DetailPageSkeleton } from "@/components/ui/skeleton";
import { useState, useEffect, useCallback } from "react";
import CategoryTreeWithInlineEdit from "@/components/admin/CategoryTreeWithInlineEdit";
import { CategoryEditDialog } from "@/components/admin/CategoryEditDialog";
import CategoryTreeWithDragDrop from "@/components/admin/CategoryTreeWithDragDrop";
import {
  getCategoryTreeView,
  updateCategory,
  deleteCategory,
  createCategory,
  reorderCategories,
} from "@/app/actions/categories";
import Image from "next/image";
import { toast } from "sonner";
import type { Category } from "@/types/api";

export const dynamic = "force-dynamic";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    parentId: "",
    isActive: true,
    displayOrder: 0,
    imageUrl: "",
  });
  const [editCategory, setEditCategory] = useState<Category | null>(null);
  const [photoCategory, setPhotoCategory] = useState<Category | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [modalLoading, setModalLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Tree interaction mode: inline editing or drag-and-drop reordering
  const [viewMode, setViewMode] = useState<"edit" | "reorder">("edit");

  const [loadError, setLoadError] = useState("");

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const response = await answered(getCategoryTreeView(), LOAD_NO_ANSWER);

    if (response.success && response.data) {
      // Filter out inactive categories recursively
      const filterActive = (cats: Category[]): Category[] => {
        return cats
          .filter((cat) => cat.isActive)
          .map((cat) => ({
            ...cat,
            children: cat.children ? filterActive(cat.children) : undefined,
          }));
      };

      const activeCategories = filterActive(response.data.categories as Category[]);
      setCategories(activeCategories);
    } else {
      setLoadError(response.message || "Failed to load categories");
      toast.error(response.message || "Failed to load categories");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    fetchCategories();
  }, [fetchCategories]);

  const findCategoryById = (cats: Category[], categoryId: string): Category | null => {
    for (const cat of cats) {
      if (cat.id === categoryId) {
        return cat;
      }
      if (cat.children && cat.children.length > 0) {
        const found = findCategoryById(cat.children, categoryId);
        if (found) return found;
      }
    }
    return null;
  };

  const handleUpdate = async (categoryId: string, newName: string) => {
    const response = await answered(updateCategory(categoryId, { name: newName }));

    if (response.success) {
      toast.success("Category updated");
      await fetchCategories();
    } else {
      toast.error(response.message || "Update failed");
      throw new Error(response.message); // Re-throw to keep edit mode open
    }
  };

  const handleSaveDetails = async (changes: { name: string; description: string }) => {
    if (!editCategory) return false;
    const response = await answered(updateCategory(editCategory.id, changes));
    if (!response.success) {
      toast.error(response.message || "Update failed");
      return false;
    }
    toast.success("Category updated");
    await fetchCategories();
    return true;
  };

  const handleDelete = async (categoryId: string) => {
    const category = findCategoryById(categories, categoryId);
    if (category) {
      setCategoryToDelete(category);
      setIsDeleteModalOpen(true);
    }
  };

  const handleReorder = async (
    categoryId: string,
    _newParentId: string | null,
    newOrder: number,
  ) => {
    const response = await answered(
      reorderCategories([{ id: categoryId, displayOrder: newOrder }]),
    );

    if (response.success) {
      toast.success("Category order updated");
      await fetchCategories();
    } else {
      toast.error(response.message || "Reorder failed");
      throw new Error(response.message); // Re-throw so dnd-kit can roll back visually
    }
  };

  const confirmDelete = async () => {
    if (!categoryToDelete) return;

    setDeleteLoading(true);
    const response = await answered(deleteCategory(categoryToDelete.id));

    if (response.success) {
      toast.success("Category deleted");
      setIsDeleteModalOpen(false);
      setCategoryToDelete(null);
      await fetchCategories();
    } else {
      toast.error(response.message || "Delete failed");
    }
    setDeleteLoading(false);
  };

  const handleOpenPhoto = (category: Category) => {
    setPhotoCategory(category);
    setPhotoUrl(category.imageUrl ?? "");
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoCategory) return;
    setModalLoading(true);
    // An empty box removes the photo (the tile falls back to its icon).
    const response = await answered(
      updateCategory(photoCategory.id, { imageUrl: photoUrl.trim() || null }),
    );
    setModalLoading(false);
    if (response.success) {
      toast.success(photoUrl.trim() ? "Category photo saved" : "Category photo removed");
      setPhotoCategory(null);
      await fetchCategories();
    } else {
      toast.error(response.message || "Could not save the photo");
    }
  };

  const handleOpenCreateModal = () => {
    setFormData({
      name: "",
      slug: "",
      description: "",
      parentId: "",
      isActive: true,
      displayOrder: 0,
      imageUrl: "",
    });
    setIsCreateModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);

    try {
      const slug =
        formData.slug ||
        formData.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");

      const categoryData = {
        name: formData.name.trim(),
        slug,
        description: formData.description.trim() || undefined,
        parentId: formData.parentId || undefined,
        isActive: formData.isActive,
        displayOrder: formData.displayOrder,
        imageUrl: formData.imageUrl.trim() || undefined,
      };

      const response = await createCategory(categoryData);

      if (response.success) {
        toast.success("Category created successfully");
        setIsCreateModalOpen(false);
        await fetchCategories();
      } else {
        toast.error(response.message || "Failed to create category");
      }
    } catch (err) {
      toast.error(thrownFields(err).message || "An error occurred");
    } finally {
      setModalLoading(false);
    }
  };

  // After a save the tree stays, with its open parents
  if (loading && categories.length === 0) {
    return <DetailPageSkeleton label="Loading categories" panels={[120, 320]} />;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl text-ibd-dark mb-1 sm:mb-2">
              Categories
            </h1>
            <p className="font-body text-xs sm:text-sm text-gray-500">
              {viewMode === "edit"
                ? "Click a name to rename it, or the pencil to edit the name and description."
                : "Drag categories (or use arrow keys) to reorder them within their level."}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 shrink-0">
            {/* Mode toggle */}
            <div className="inline-flex rounded-xl border border-gray-200 p-0.5 bg-gray-50">
              <button
                onClick={() => setViewMode("edit")}
                className={`min-h-9 px-3 py-1.5 rounded-lg font-body font-bold text-xs transition-colors ${
                  viewMode === "edit"
                    ? "bg-ibd-navy text-white"
                    : "text-gray-600 hover:text-ibd-navy"
                }`}
              >
                ✏️ Edit
              </button>
              <button
                onClick={() => setViewMode("reorder")}
                className={`min-h-9 px-3 py-1.5 rounded-lg font-body font-bold text-xs transition-colors ${
                  viewMode === "reorder"
                    ? "bg-ibd-navy text-white"
                    : "text-gray-600 hover:text-ibd-navy"
                }`}
              >
                ⇅ Reorder
              </button>
            </div>
            <button
              onClick={handleOpenCreateModal}
              className="w-full sm:w-auto bg-ibd-navy text-white px-4 py-2.5 rounded-xl font-body font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors shrink-0"
            >
              + Add Category
            </button>
          </div>
        </div>
      </div>

      {/* Category Tree with Inline Edit */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {categories.length === 0 && loadError ? (
          // Not "no categories": inviting a new one here would invite a duplicate
          <div className="p-8 text-center sm:p-12">
            <p role="alert" className="font-body text-sm text-red-700">
              The categories could not be loaded. {loadError}
            </p>
            <button
              onClick={() => void fetchCategories()}
              className="mt-4 min-h-11 px-3 text-ibd-navy font-body font-bold text-sm hover:underline"
            >
              Try again
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-body text-sm text-gray-400">No categories found</p>
            <button
              onClick={handleOpenCreateModal}
              className="mt-4 text-ibd-navy font-body font-bold text-sm hover:underline"
            >
              Create your first category
            </button>
          </div>
        ) : viewMode === "reorder" ? (
          <CategoryTreeWithDragDrop
            categories={categories}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
            onReorder={handleReorder}
            loading={false}
          />
        ) : (
          <CategoryTreeWithInlineEdit
            categories={categories}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
            onEdit={setEditCategory}
            onEditPhoto={handleOpenPhoto}
            loading={false}
          />
        )}
      </div>

      {editCategory && (
        <CategoryEditDialog
          key={editCategory.id}
          category={editCategory}
          onSave={handleSaveDetails}
          onClose={() => setEditCategory(null)}
        />
      )}

      {/* Photo Modal */}
      {photoCategory && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="photo-modal-title"
        >
          <form
            onSubmit={handleSavePhoto}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-5 sm:p-6 space-y-4"
          >
            <h2 id="photo-modal-title" className="font-heading text-lg text-ibd-dark">
              Photo for &ldquo;{photoCategory.name}&rdquo;
            </h2>
            {photoUrl.trim().startsWith("https://res.cloudinary.com/") && (
              <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-2xl bg-ibd-cream">
                <Image
                  src={photoUrl.trim()}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover"
                  unoptimized
                />
              </div>
            )}
            <div>
              <label
                htmlFor="category-photo-url"
                className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
              >
                Photo URL
              </label>
              <input
                id="category-photo-url"
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                placeholder="https://res.cloudinary.com/…"
              />
              <p className="font-body text-xs text-gray-400 mt-1">
                A Cloudinary image link. Leave empty to remove the photo.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPhotoCategory(null)}
                className="px-4 py-2.5 rounded-xl font-body font-bold text-sm text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalLoading}
                className="bg-ibd-navy text-white px-5 py-2.5 rounded-xl font-body font-bold text-sm hover:bg-ibd-dark disabled:opacity-60"
              >
                {modalLoading ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-none sm:rounded-2xl shadow-2xl max-w-lg w-full h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-4 sm:p-6 border-b border-gray-100 z-10">
              <h2 className="font-heading text-lg sm:text-xl text-ibd-dark">Add Category</h2>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-4 sm:p-6 space-y-4">
              <div>
                <label
                  htmlFor="page-category-name"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                >
                  Category Name *
                </label>
                <input
                  id="page-category-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="e.g., Spiral Notebooks"
                />
              </div>

              <div>
                <label
                  htmlFor="page-parent-category"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                >
                  Parent Category
                </label>
                <select
                  id="page-parent-category"
                  value={formData.parentId}
                  onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                >
                  <option value="">None (Top Level)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <p className="font-body text-xs text-gray-400 mt-1">
                  Select a parent to create a subcategory
                </p>
              </div>

              <div>
                <label
                  htmlFor="page-slug"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                >
                  Slug
                </label>
                <input
                  id="page-slug"
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="Auto-generated if empty"
                />
                <p className="font-body text-xs text-gray-400 mt-1">
                  Leave empty to auto-generate from name
                </p>
              </div>

              <div>
                <label
                  htmlFor="page-description"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="page-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 resize-none"
                  placeholder="Optional description"
                />
              </div>

              <div>
                <label
                  htmlFor="page-display-order"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                >
                  Display Order
                </label>
                <input
                  id="page-display-order"
                  type="number"
                  value={formData.displayOrder}
                  onChange={(e) =>
                    setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 })
                  }
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="0"
                />
                <p className="font-body text-xs text-gray-400 mt-1">Lower numbers appear first</p>
              </div>

              <div>
                <label
                  htmlFor="page-photo-url"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
                >
                  Photo URL
                </label>
                <input
                  id="page-photo-url"
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="https://res.cloudinary.com/…"
                />
                <p className="font-body text-xs text-gray-400 mt-1">
                  Optional. Shown on the homepage category tiles; a Cloudinary image link only.
                </p>
              </div>

              <div>
                <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-5 h-5 text-ibd-navy border-gray-300 rounded focus:ring-2 focus:ring-ibd-navy/20"
                  />
                  <div>
                    <p className="font-body font-bold text-sm text-ibd-dark">Active</p>
                    <p className="font-body text-xs text-gray-500">
                      Category is visible to customers
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 pt-2">
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="w-full sm:flex-1 bg-ibd-navy text-white px-6 py-3 rounded-xl font-body font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {modalLoading ? "Creating..." : "Create Category"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  disabled={modalLoading}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-body font-bold text-xs sm:text-sm border-2 border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && categoryToDelete && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="shrink-0 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-heading text-lg text-ibd-dark mb-2">Delete Category</h3>
                <p className="font-body text-sm text-gray-600 mb-1">
                  Are you sure you want to delete{" "}
                  <span className="font-bold text-ibd-dark">"{categoryToDelete.name}"</span>?
                </p>
                <p className="font-body text-xs text-red-600">This action cannot be undone.</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setCategoryToDelete(null);
                }}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2.5 rounded-xl font-body font-bold text-sm border-2 border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2.5 rounded-xl font-body font-bold text-sm bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleteLoading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
