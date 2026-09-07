"use client";

import { useState, useEffect } from "react";
import { createCategory, updateCategory, deleteCategory } from "@/app/actions/admin";
import { getCategoryTreeView } from "@/app/actions/products";
import type { Category } from "@/types/api";

interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
  _count?: {
    productCategories: number;
  };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [allCategories, setAllCategories] = useState<CategoryWithChildren[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    parentId: "",
    isActive: true,
    displayOrder: 0,
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      // Fetch tree view from the API endpoint using server action
      const response = await getCategoryTreeView();

      if (response.success && response.data) {
        const treeData = response.data.categories || [];
        setCategories(treeData as CategoryWithChildren[]);
        // Flatten for parent selection dropdown
        setAllCategories(flattenCategories(treeData as CategoryWithChildren[]));
      } else {
        setError(response.message || "Failed to load categories");
      }
    } catch (err) {
      console.error("Category fetch error:", err);
      setError("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  const flattenCategories = (cats: CategoryWithChildren[]): CategoryWithChildren[] => {
    const result: CategoryWithChildren[] = [];

    const flatten = (items: CategoryWithChildren[], depth = 0) => {
      items.forEach(item => {
        result.push({ ...item, displayOrder: depth });
        if (item.children && item.children.length > 0) {
          flatten(item.children, depth + 1);
        }
      });
    };

    flatten(cats);
    return result;
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const handleOpenModal = (category?: CategoryWithChildren) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || "",
        parentId: category.parentId || "",
        isActive: category.isActive,
        displayOrder: category.displayOrder || 0
      });
    } else {
      setEditingCategory(null);
      setFormData({
        name: "",
        slug: "",
        description: "",
        parentId: "",
        isActive: true,
        displayOrder: 0,
      });
    }
    setIsModalOpen(true);
    setError("");
    setSuccess("");
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
    setFormData({
      name: "",
      slug: "",
      description: "",
      parentId: "",
      isActive: true,
      displayOrder: 0,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setError("");

    try {
      const slug = formData.slug || formData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      const categoryData = {
        name: formData.name.trim(),
        slug,
        description: formData.description.trim(),
        parentId: formData.parentId || undefined,
        isActive: formData.isActive,
        displayOrder: formData.displayOrder,
      };

      let response;
      if (editingCategory) {
        response = await updateCategory(editingCategory.id, categoryData);
      } else {
        response = await createCategory(categoryData);
      }

      if (response.success) {
        setSuccess(editingCategory ? "Category updated successfully" : "Category created successfully");
        handleCloseModal();
        fetchCategories();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(response.message || "Failed to save category");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async (categoryId: string, categoryName: string) => {
    if (!confirm(`Are you sure you want to delete "${categoryName}"?`)) {
      return;
    }

    try {
      const response = await deleteCategory(categoryId);
      if (response.success) {
        setSuccess("Category deleted successfully");
        fetchCategories();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(response.message || "Failed to delete category");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    }
  };

  const renderCategoryTree = (cats: CategoryWithChildren[], depth = 0) => {
    return cats.map((category) => {
      const hasChildren = category.children && category.children.length > 0;
      const isExpanded = expandedCategories.has(category.id);
      const productCount = category._count?.productCategories || 0;

      return (
        <div key={category.id} className="border-b border-gray-100 last:border-b-0">
          <div
            className={`flex items-center gap-2 p-4 hover:bg-gray-50/50 transition-colors ${
              depth > 0 ? 'bg-gray-50/30' : ''
            }`}
            style={{ paddingLeft: `${depth * 2 + 1}rem` }}
          >
            {/* Expand/Collapse Button */}
            {hasChildren ? (
              <button
                onClick={() => toggleCategory(category.id)}
                className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
              >
                {isExpanded ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </button>
            ) : (
              <div className="w-6" />
            )}

            {/* Category Icon */}
            <div className="flex-shrink-0 text-gray-400">
              {hasChildren ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              )}
            </div>

            {/* Category Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-jaldi font-bold text-sm text-ibd-dark truncate">
                  {category.name}
                </p>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-jaldi font-bold shrink-0 ${
                    category.isActive
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "bg-gray-100 text-gray-600 border border-gray-200"
                  }`}
                >
                  {category.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              {category.description && (
                <p className="font-jaldi text-xs text-gray-500 mt-0.5 truncate">
                  {category.description}
                </p>
              )}
            </div>

            {/* Product Count */}
            <div className="flex-shrink-0 px-3">
              <p className="font-jaldi text-sm text-gray-600">
                {productCount} {productCount === 1 ? 'product' : 'products'}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => handleOpenModal(category)}
                className="px-3 py-1.5 text-xs font-jaldi font-bold text-ibd-navy border border-ibd-navy rounded-lg hover:bg-ibd-navy hover:text-white transition-colors"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(category.id, category.name)}
                className="px-3 py-1.5 text-xs font-jaldi font-bold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>

          {/* Render Children */}
          {hasChildren && isExpanded && renderCategoryTree(category.children!, depth + 1)}
        </div>
      );
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-ibd-navy border-t-transparent" />
          <p className="font-jaldi text-sm text-gray-500 mt-3">Loading categories...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="font-jacquesShadow text-xl sm:text-2xl text-ibd-dark uppercase tracking-wide mb-1 sm:mb-2">
              Categories
            </h1>
            <p className="font-jaldi text-xs sm:text-sm text-gray-500">
              Manage product categories and subcategories
            </p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="w-full sm:w-auto bg-ibd-navy text-white px-4 py-2.5 rounded-xl font-jaldi font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors shrink-0"
          >
            + Add Category
          </button>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-600 font-jaldi text-xs sm:text-sm">
          {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 font-jaldi text-xs sm:text-sm">
          {error}
        </div>
      )}

      {/* Category Tree */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {categories.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-jaldi text-sm text-gray-400">No categories found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {renderCategoryTree(categories)}
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-none sm:rounded-2xl shadow-2xl max-w-lg w-full h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-4 sm:p-6 border-b border-gray-100 z-10">
              <h2 className="font-jacquesShadow text-lg sm:text-xl text-ibd-dark uppercase tracking-wide">
                {editingCategory ? "Edit Category" : "Add Category"}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="e.g., Spiral Notebooks"
                />
              </div>

              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                  Parent Category
                </label>
                <select
                  value={formData.parentId}
                  onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                >
                  <option value="">None (Top Level)</option>
                  {allCategories
                    .filter(cat => !cat.parentId && (!editingCategory || cat.id !== editingCategory.id))
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                </select>
                <p className="font-jaldi text-xs text-gray-400 mt-1">
                  Select a parent to create a subcategory
                </p>
              </div>

              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                  Slug
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="Auto-generated if empty"
                />
                <p className="font-jaldi text-xs text-gray-400 mt-1">
                  Leave empty to auto-generate from name
                </p>
              </div>

              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 resize-none"
                  placeholder="Optional description"
                />
              </div>

              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5">
                  Display Order
                </label>
                <input
                  type="number"
                  value={formData.displayOrder}
                  onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  placeholder="0"
                />
                <p className="font-jaldi text-xs text-gray-400 mt-1">
                  Lower numbers appear first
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
                    <p className="font-jaldi font-bold text-sm text-ibd-dark">Active</p>
                    <p className="font-jaldi text-xs text-gray-500">
                      Category is visible to customers
                    </p>
                  </div>
                </label>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 font-jaldi text-sm">
                  {error}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 pt-2">
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="w-full sm:flex-1 bg-ibd-navy text-white px-6 py-3 rounded-xl font-jaldi font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {modalLoading ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={modalLoading}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-jaldi font-bold text-xs sm:text-sm border-2 border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
