"use client";

import { useState, useEffect } from "react";
import { getCategories } from "@/app/actions/products";
import { createCategory, updateCategory, deleteCategory } from "@/app/actions/admin";
import type { Category } from "@/types/api";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    isActive: true,
    displayOrder: 0,
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await getCategories();
      if (response.success && response.data) {
        setCategories(response.data.categories);
      }
    } catch (err) {
      setError("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || "",
        isActive: category.isActive,
        displayOrder: category.displayOrder || 0
      });
    } else {
      // Calculate the next display order for new categories
      const maxDisplayOrder = categories.reduce((max, cat) => {
        const order = cat.displayOrder ?? 0;
        return order > max ? order : max;
      }, -1);
      const nextDisplayOrder = maxDisplayOrder + 1;

      setEditingCategory(null);
      setFormData({
        name: "",
        slug: "",
        description: "",
        isActive: true,
        displayOrder: nextDisplayOrder,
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
      isActive: true,
      displayOrder: 0,
    });
  };

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setError("");

    try {
      // Generate slug from name if not provided
      const slug = formData.slug || formData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      const categoryData = {
        name: formData.name.trim(),
        slug,
        description: formData.description.trim(),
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
              Manage product categories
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

      {/* Categories - Desktop Table View */}
      <div className="hidden md:block bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-left font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">
                  Name
                </th>
                <th className="px-4 py-3 text-left font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">
                  Slug
                </th>
                <th className="px-4 py-3 text-left font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">
                  Status
                </th>
                <th className="px-4 py-3 text-left font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">
                  Products
                </th>
                <th className="px-4 py-3 text-right font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <p className="font-jaldi text-sm text-gray-400">No categories found</p>
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <tr key={category.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-jaldi font-bold text-sm text-ibd-dark">
                          {category.name}
                        </p>
                        {category.description && (
                          <p className="font-jaldi text-xs text-gray-500 mt-0.5">
                            {category.description}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <code className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {category.slug}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-jaldi font-bold ${
                          category.isActive
                            ? "bg-green-50 text-green-700 border border-green-200"
                            : "bg-gray-100 text-gray-600 border border-gray-200"
                        }`}
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-jaldi text-sm text-gray-600">
                        {category._count?.productCategories || 0} products
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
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
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Categories - Mobile Card View */}
      <div className="md:hidden space-y-3">
        {categories.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
            <p className="font-jaldi text-sm text-gray-400">No categories found</p>
          </div>
        ) : (
          categories.map((category) => (
            <div
              key={category.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm p-4"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <p className="font-jaldi font-bold text-sm text-ibd-dark">
                    {category.name}
                  </p>
                  {category.description && (
                    <p className="font-jaldi text-xs text-gray-500 mt-0.5 line-clamp-2">
                      {category.description}
                    </p>
                  )}
                </div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-jaldi font-bold shrink-0 ml-2 ${
                    category.isActive
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "bg-gray-100 text-gray-600 border border-gray-200"
                  }`}
                >
                  {category.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <code className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                  {category.slug}
                </code>
                <span className="font-jaldi text-xs text-gray-500 ml-auto">
                  {category._count?.productCategories || 0} products
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenModal(category)}
                  className="flex-1 px-3 py-2 text-xs font-jaldi font-bold text-ibd-navy border border-ibd-navy rounded-lg hover:bg-ibd-navy hover:text-white transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(category.id, category.name)}
                  className="flex-1 px-3 py-2 text-xs font-jaldi font-bold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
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
                  placeholder="e.g., Notebooks"
                />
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
                  onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) })}
                  inputMode="numeric"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 resize-none"
                  placeholder="Auto-set to last position"
                />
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
