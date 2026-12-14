"use client";

import { thrownFields } from "@/lib/errors";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { formatRs } from "@/lib/shipping";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  getAllShippingMethodsAdmin,
  createShippingMethod,
  updateShippingMethod,
  deleteShippingMethod,
  type CreateShippingMethodData,
  type UpdateShippingMethodData,
} from "@/app/actions/adminShipping";
import type { ShippingMethod } from "@/types/api";
import RegionPrices from "./RegionPrices";

export const dynamic = "force-dynamic";

export default function AdminShippingMethodsPage() {
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  /** Prices by region (spec 060); null from a backend that does not have them */
  const [regional, setRegional] = useState<{ enabled: boolean; missing: string[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingMethod, setEditingMethod] = useState<ShippingMethod | null>(null);

  // Delete confirmation
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState<CreateShippingMethodData>({
    name: "",
    code: "",
    description: "",
    duration: "",
    baseCost: 0,
    freeShippingThreshold: null,
    conditionalCost: null,
    isActive: true,
    displayOrder: 0,
    karachiOnly: false,
    offeredInKarachi: true,
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  /** Read everything again without the loading state, which would throw away what is typed in other methods' cards */
  const refreshQuietly = useCallback(async () => {
    setError("");
    try {
      const response = await getAllShippingMethodsAdmin();
      if (response.success && response.data) {
        const { shippingMethods: methods, regionalDelivery, missingRegions } = response.data;
        setShippingMethods(methods);
        setRegional(
          regionalDelivery === undefined
            ? null
            : { enabled: regionalDelivery, missing: missingRegions ?? [] },
        );
      } else {
        setError(response.message || "Failed to load shipping methods");
      }
    } catch {
      setError("Failed to load shipping methods");
    }
  }, []);

  const fetchShippingMethods = useCallback(async () => {
    setLoading(true);
    await refreshQuietly();
    setLoading(false);
  }, [refreshQuietly]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    fetchShippingMethods();
  }, [fetchShippingMethods]);

  const handleOpenCreateModal = () => {
    setModalMode("create");
    setEditingMethod(null);
    setFormData({
      name: "",
      code: "",
      description: "",
      duration: "",
      baseCost: 0,
      freeShippingThreshold: null,
      conditionalCost: null,
      isActive: true,
      displayOrder: 0,
      karachiOnly: false,
      offeredInKarachi: true,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const handleOpenEditModal = (method: ShippingMethod) => {
    setModalMode("edit");
    setEditingMethod(method);
    setFormData({
      name: method.name,
      code: method.code,
      description: method.description || "",
      duration: method.duration,
      baseCost: method.baseCost,
      freeShippingThreshold: method.freeShippingThreshold ?? null,
      conditionalCost: method.conditionalCost ?? null,
      isActive: method.isActive ?? true,
      displayOrder: method.displayOrder ?? 0,
      karachiOnly: method.karachiOnly ?? false,
      offeredInKarachi: method.offeredInKarachi ?? true,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingMethod(null);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setError("");
    setSuccess("");
    setFormErrors({});

    try {
      let response;

      if (modalMode === "create") {
        response = await createShippingMethod(formData);
      } else if (editingMethod) {
        const updateData: UpdateShippingMethodData = { ...formData };
        response = await updateShippingMethod(editingMethod.id, updateData);
      }

      if (response && response.success) {
        setSuccess(
          modalMode === "create"
            ? "Shipping method created successfully"
            : "Shipping method updated successfully",
        );
        handleCloseModal();
        fetchShippingMethods();

        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(""), 3000);
      } else {
        // Parse validation errors if available
        if (response?.error?.details && Array.isArray(response.error.details)) {
          const errors: Record<string, string> = {};
          (response.error.details as { field?: string; message?: string }[]).forEach((detail) => {
            if (detail.field && detail.message) {
              errors[detail.field] = detail.message;
            }
          });
          setFormErrors(errors);
          setError("Please fix the validation errors below");
        } else {
          setError(response?.message || "Failed to save shipping method");
        }
      }
    } catch (err) {
      setError(thrownFields(err).message || "Failed to save shipping method");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setFormLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await deleteShippingMethod(id);

      if (response.success) {
        setSuccess("Shipping method deleted successfully");
        setDeleteConfirm(null);
        fetchShippingMethods();

        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(response.message || "Failed to delete shipping method");
      }
    } catch (err) {
      setError(thrownFields(err).message || "Failed to delete shipping method");
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl text-ibd-dark">Shipping Methods</h1>
          <p className="font-body text-sm text-gray-500 mt-1">
            Manage shipping methods and delivery options
          </p>
        </div>
        <button onClick={handleOpenCreateModal} className="btn-primary flex items-center gap-2">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Method
        </button>
      </div>

      {/* Success Message */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl font-body text-sm"
          >
            {success}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl font-body text-sm"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shipping Methods List */}
      {loading ? (
        <AdminCardListSkeleton label="Loading shipping methods" rows={3} />
      ) : shippingMethods.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <svg
            className="w-16 h-16 text-gray-300 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
            />
          </svg>
          <p className="font-body text-gray-500 mb-4">No shipping methods found.</p>
          <button
            onClick={handleOpenCreateModal}
            className="btn-primary inline-flex items-center gap-2"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Create First Method
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shippingMethods.map((method) => (
            <motion.div
              key={method.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg transition-shadow"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h2 className="font-body font-bold text-lg text-ibd-dark mb-1">{method.name}</h2>
                  <p className="font-body text-xs uppercase tracking-wider text-gray-500">
                    {method.code}
                  </p>
                </div>
                <span
                  className={`inline-flex px-2.5 py-1 rounded-full font-body text-xs font-bold ${
                    method.isActive !== false
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {method.isActive !== false ? "Active" : "Inactive"}
                </span>
              </div>

              {/* Description */}
              {method.description && (
                <p className="font-body text-sm text-gray-600 mb-4">{method.description}</p>
              )}

              {/* Details */}
              <div className="space-y-3 mb-4">
                {/* Duration */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                    <svg
                      className="w-4 h-4 text-blue-600"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="font-body text-xs text-gray-500">Duration</p>
                    <p className="font-body font-bold text-sm text-gray-700">{method.duration}</p>
                  </div>
                </div>

                {/* Base Cost */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center shrink-0">
                    <svg
                      className="w-4 h-4 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="font-body text-xs text-gray-500">Base Cost</p>
                    <p className="font-body font-bold text-sm text-ibd-navy">
                      {method.baseCost === 0 ? "Free" : formatRs(method.baseCost)}
                    </p>
                  </div>
                </div>

                {/* Conditional Pricing */}
                {method.freeShippingThreshold && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <svg
                        className="w-4 h-4 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
                        />
                      </svg>
                      <span className="font-body text-xs font-bold text-blue-900">
                        Conditional Pricing
                      </span>
                    </div>
                    <div className="font-body text-xs text-blue-700 space-y-1">
                      <p>
                        • Below {formatRs(method.freeShippingThreshold)}:{" "}
                        {formatRs(method.conditionalCost ?? method.baseCost)}
                      </p>
                      <p>• Above {formatRs(method.freeShippingThreshold)}: Free</p>
                    </div>
                  </div>
                )}

                {/* Display Order */}
                {method.displayOrder !== undefined && method.displayOrder !== null && (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                      <svg
                        className="w-4 h-4 text-purple-600"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4 6h16M4 12h16M4 18h16"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="font-body text-xs text-gray-500">Display Order</p>
                      <p className="font-body font-bold text-sm text-gray-700">
                        {method.displayOrder}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <button
                  onClick={() => handleOpenEditModal(method)}
                  className="flex-1 px-3 py-2 text-sm font-body font-bold text-ibd-navy bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                    />
                  </svg>
                  Edit
                </button>
                <button
                  onClick={() => setDeleteConfirm(method.id)}
                  className="flex-1 px-3 py-2 text-sm font-body font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                  Delete
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {regional && shippingMethods.length > 0 && (
        <RegionPrices
          methods={shippingMethods}
          enabled={regional.enabled}
          missingRegions={regional.missing}
          onEditMethod={handleOpenEditModal}
          onChanged={refreshQuietly}
        />
      )}

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={handleCloseModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading text-2xl text-ibd-dark">
                  {modalMode === "create" ? "Add Shipping Method" : "Edit Shipping Method"}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Error Summary */}
                {Object.keys(formErrors).length > 0 && (
                  <div className="bg-red-50 border-l-4 border-red-400 rounded-r-lg p-4">
                    <div className="flex items-start gap-3">
                      <svg
                        className="w-5 h-5 text-red-400 shrink-0 mt-0.5"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <div>
                        <p className="font-body text-sm text-red-800 font-bold mb-2">
                          Please fix the following errors:
                        </p>
                        <ul className="font-body text-sm text-red-700 space-y-1.5">
                          {Object.entries(formErrors).map(([field, message]) => (
                            <li key={field} className="flex items-start gap-2">
                              <span className="text-red-400">•</span>
                              <span>
                                <strong className="capitalize">{field}:</strong> {message}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Basic Information Section */}
                <div className="space-y-4">
                  <h3 className="font-body font-bold text-sm text-gray-900 uppercase tracking-wide border-b pb-2">
                    Basic Information
                  </h3>

                  {/* Name */}
                  <div>
                    <label
                      htmlFor="page-method-name"
                      className="block font-body font-bold text-sm text-gray-700 mb-2"
                    >
                      Method Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="page-method-name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => {
                          setFormData({ ...formData, name: e.target.value });
                          if (formErrors.name) {
                            const newErrors = { ...formErrors };
                            delete newErrors.name;
                            setFormErrors(newErrors);
                          }
                        }}
                        disabled={formLoading}
                        className={`w-full px-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200
                          ${
                            formErrors.name
                              ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                              : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                          }
                          disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                          placeholder:text-gray-400`}
                        placeholder="e.g., Standard Delivery"
                        required
                      />
                    </div>
                    {formErrors.name && (
                      <p className="font-body text-xs text-red-600 mt-1.5 flex items-center gap-1.5">
                        <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formErrors.name}
                      </p>
                    )}
                    {!formErrors.name && (
                      <p className="font-body text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                        <svg
                          className="w-4 h-4 shrink-0 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        Display name for customers (3-100 characters)
                      </p>
                    )}
                  </div>

                  {/* Code */}
                  <div>
                    <label
                      htmlFor="page-code"
                      className="block font-body font-bold text-sm text-gray-700 mb-2"
                    >
                      Code <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg
                          className="w-5 h-5 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5"
                          />
                        </svg>
                      </div>
                      <input
                        id="page-code"
                        type="text"
                        value={formData.code}
                        onChange={(e) => {
                          setFormData({
                            ...formData,
                            code: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                          });
                          if (formErrors.code) {
                            const newErrors = { ...formErrors };
                            delete newErrors.code;
                            setFormErrors(newErrors);
                          }
                        }}
                        disabled={formLoading}
                        className={`w-full pl-10 pr-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200 font-mono
                          ${
                            formErrors.code
                              ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                              : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                          }
                          disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                          placeholder:text-gray-400 placeholder:font-sans`}
                        placeholder="e.g., standard-delivery"
                        required
                      />
                    </div>
                    {formErrors.code && (
                      <p className="font-body text-xs text-red-600 mt-1.5 flex items-center gap-1.5">
                        <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formErrors.code}
                      </p>
                    )}
                    {!formErrors.code && (
                      <p className="font-body text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                        <svg
                          className="w-4 h-4 shrink-0 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        Unique identifier: lowercase, numbers, hyphens (auto-formatted)
                      </p>
                    )}
                  </div>
                </div>

                {/* Delivery Details Section */}
                <div className="space-y-4">
                  <h3 className="font-body font-bold text-sm text-gray-900 uppercase tracking-wide border-b pb-2">
                    Delivery Details
                  </h3>

                  {/* Duration */}
                  <div>
                    <label
                      htmlFor="page-delivery-duration"
                      className="block font-body font-bold text-sm text-gray-700 mb-2"
                    >
                      Delivery Duration <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg
                          className="w-5 h-5 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </div>
                      <input
                        id="page-delivery-duration"
                        type="text"
                        value={formData.duration}
                        onChange={(e) => {
                          setFormData({ ...formData, duration: e.target.value });
                          if (formErrors.duration) {
                            const newErrors = { ...formErrors };
                            delete newErrors.duration;
                            setFormErrors(newErrors);
                          }
                        }}
                        disabled={formLoading}
                        className={`w-full pl-10 pr-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200
                          ${
                            formErrors.duration
                              ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                              : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                          }
                          disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                          placeholder:text-gray-400`}
                        placeholder="e.g., 3-5 business days"
                        required
                      />
                    </div>
                    {formErrors.duration && (
                      <p className="font-body text-xs text-red-600 mt-1.5 flex items-center gap-1.5">
                        <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formErrors.duration}
                      </p>
                    )}
                    {!formErrors.duration && (
                      <p className="font-body text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                        <svg
                          className="w-4 h-4 shrink-0 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        Min 3 chars (e.g., "1-2 days", "Same day", "Next day")
                      </p>
                    )}
                  </div>

                  {/* Base Cost */}
                  <div>
                    <label className="block font-body font-bold text-sm text-gray-700 mb-2">
                      Base Cost <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="font-body text-gray-500 font-bold">Rs</span>
                      </div>
                      <input
                        type="number"
                        value={formData.baseCost}
                        onChange={(e) => {
                          setFormData({ ...formData, baseCost: parseFloat(e.target.value) || 0 });
                          if (formErrors.baseCost) {
                            const newErrors = { ...formErrors };
                            delete newErrors.baseCost;
                            setFormErrors(newErrors);
                          }
                        }}
                        disabled={formLoading}
                        className={`w-full pl-10 pr-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200
                          ${
                            formErrors.baseCost
                              ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                              : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                          }
                          disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                          placeholder:text-gray-400`}
                        placeholder="0"
                        step="0.01"
                        min="0"
                        required
                      />
                    </div>
                    {formErrors.baseCost && (
                      <p className="font-body text-xs text-red-600 mt-1.5 flex items-center gap-1.5">
                        <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formErrors.baseCost}
                      </p>
                    )}
                    {!formErrors.baseCost && (
                      <p className="font-body text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                        <svg
                          className="w-4 h-4 shrink-0 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        Enter 0 for free shipping
                      </p>
                    )}
                  </div>

                  {/* Conditional Pricing Section */}
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                        <svg
                          className="w-5 h-5 text-blue-600"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
                          />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-body font-bold text-sm text-blue-900 mb-1">
                          Conditional Pricing (Optional)
                        </h4>
                        <p className="font-body text-xs text-blue-700 leading-relaxed">
                          Set a threshold to offer free shipping above a certain order total. When
                          enabled, orders below the threshold will use the conditional cost.
                        </p>
                      </div>
                    </div>

                    {/* Free Shipping Threshold */}
                    <div>
                      <label className="block font-body font-bold text-sm text-gray-700 mb-2">
                        Free Shipping Threshold{" "}
                        <span className="text-gray-400 font-normal">(Optional)</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <span className="font-body text-gray-500 font-bold">Rs</span>
                        </div>
                        <input
                          type="number"
                          value={formData.freeShippingThreshold ?? ""}
                          onChange={(e) => {
                            const value = e.target.value === "" ? null : parseFloat(e.target.value);
                            setFormData({ ...formData, freeShippingThreshold: value });
                            if (formErrors.freeShippingThreshold) {
                              const newErrors = { ...formErrors };
                              delete newErrors.freeShippingThreshold;
                              setFormErrors(newErrors);
                            }
                          }}
                          disabled={formLoading}
                          className={`w-full pl-10 pr-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200
                            ${
                              formErrors.freeShippingThreshold
                                ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                                : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                            }
                            disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                            placeholder:text-gray-400`}
                          placeholder="e.g., 1000"
                          step="0.01"
                          min="0"
                        />
                      </div>
                      {formErrors.freeShippingThreshold && (
                        <p className="font-body text-xs text-red-600 mt-1.5 flex items-center gap-1.5">
                          <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formErrors.freeShippingThreshold}
                        </p>
                      )}
                      {!formErrors.freeShippingThreshold && (
                        <p className="font-body text-xs text-blue-700 mt-1.5 flex items-center gap-1.5">
                          <svg
                            className="w-4 h-4 shrink-0 text-blue-500"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          Orders above this amount get free shipping (e.g., Rs. 1000)
                        </p>
                      )}
                    </div>

                    {/* Conditional Cost */}
                    <div>
                      <label className="block font-body font-bold text-sm text-gray-700 mb-2">
                        Conditional Cost{" "}
                        <span className="text-gray-400 font-normal">(Optional)</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <span className="font-body text-gray-500 font-bold">Rs</span>
                        </div>
                        <input
                          type="number"
                          value={formData.conditionalCost ?? ""}
                          onChange={(e) => {
                            const value = e.target.value === "" ? null : parseFloat(e.target.value);
                            setFormData({ ...formData, conditionalCost: value });
                            if (formErrors.conditionalCost) {
                              const newErrors = { ...formErrors };
                              delete newErrors.conditionalCost;
                              setFormErrors(newErrors);
                            }
                          }}
                          disabled={formLoading}
                          className={`w-full pl-10 pr-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200
                            ${
                              formErrors.conditionalCost
                                ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                                : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                            }
                            disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                            placeholder:text-gray-400`}
                          placeholder="e.g., 200"
                          step="0.01"
                          min="0"
                        />
                      </div>
                      {formErrors.conditionalCost && (
                        <p className="font-body text-xs text-red-600 mt-1.5 flex items-center gap-1.5">
                          <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formErrors.conditionalCost}
                        </p>
                      )}
                      {!formErrors.conditionalCost && (
                        <p className="font-body text-xs text-blue-700 mt-1.5 flex items-center gap-1.5">
                          <svg
                            className="w-4 h-4 shrink-0 text-blue-500"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          Cost for orders below threshold (uses base cost if not set)
                        </p>
                      )}
                    </div>

                    {/* Example Display */}
                    {formData.freeShippingThreshold && (
                      <div className="bg-white border border-blue-200 rounded-lg p-3">
                        <p className="font-body text-xs font-bold text-gray-700 mb-2">Example:</p>
                        <ul className="font-body text-xs text-gray-600 space-y-1">
                          <li className="flex items-start gap-2">
                            <span className="text-blue-500 mt-0.5">•</span>
                            <span>
                              Order {formatRs(formData.freeShippingThreshold - 100)} → Shipping:{" "}
                              {formatRs(formData.conditionalCost ?? formData.baseCost)}
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="text-green-500 mt-0.5">•</span>
                            <span>
                              Order {formatRs(formData.freeShippingThreshold)}+ → Shipping: Free
                            </span>
                          </li>
                        </ul>
                      </div>
                    )}
                  </div>

                  {regional && (
                    <fieldset className="space-y-2">
                      <legend className="block font-body font-bold text-sm text-gray-700 mb-2">
                        Where it is offered
                      </legend>
                      <label className="flex min-h-9 cursor-pointer items-center gap-2.5 font-body text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={formData.offeredInKarachi !== false}
                          disabled={formLoading || formData.karachiOnly}
                          onChange={(e) =>
                            setFormData({ ...formData, offeredInKarachi: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-gray-300 text-ibd-navy"
                        />
                        Offered in Karachi, at the prices above
                      </label>
                      <label className="flex min-h-9 cursor-pointer items-center gap-2.5 font-body text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={formData.karachiOnly === true}
                          disabled={formLoading}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              karachiOnly: e.target.checked,
                              ...(e.target.checked ? { offeredInKarachi: true } : {}),
                            })
                          }
                          className="h-4 w-4 rounded border-gray-300 text-ibd-navy"
                        />
                        Karachi only
                      </label>
                    </fieldset>
                  )}

                  {/* Description */}
                  <div>
                    <label
                      htmlFor="page-description"
                      className="block font-body font-bold text-sm text-gray-700 mb-2"
                    >
                      Description <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      id="page-description"
                      value={formData.description || ""}
                      onChange={(e) => {
                        setFormData({ ...formData, description: e.target.value });
                        if (formErrors.description) {
                          const newErrors = { ...formErrors };
                          delete newErrors.description;
                          setFormErrors(newErrors);
                        }
                      }}
                      disabled={formLoading}
                      rows={3}
                      maxLength={500}
                      className={`w-full px-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200 resize-none
                        ${
                          formErrors.description
                            ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                            : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                        }
                        disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                        placeholder:text-gray-400`}
                      placeholder="e.g., Reliable delivery within 3-5 business days to your doorstep"
                    />
                    <div className="flex items-center justify-between mt-1.5">
                      {formErrors.description ? (
                        <p className="font-body text-xs text-red-600 flex items-center gap-1.5">
                          <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formErrors.description}
                        </p>
                      ) : (
                        <p className="font-body text-xs text-gray-500">
                          Additional details for customers
                        </p>
                      )}
                      <p className="font-body text-xs text-gray-400">
                        {formData.description?.length || 0}/500
                      </p>
                    </div>
                  </div>
                </div>

                {/* Settings Section */}
                <div className="space-y-4">
                  <h3 className="font-body font-bold text-sm text-gray-900 uppercase tracking-wide border-b pb-2">
                    Settings
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Display Order */}
                    <div>
                      <label
                        htmlFor="page-display-order"
                        className="block font-body font-bold text-sm text-gray-700 mb-2"
                      >
                        Display Order
                      </label>
                      <input
                        id="page-display-order"
                        type="number"
                        value={formData.displayOrder ?? 0}
                        onChange={(e) => {
                          setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 });
                          if (formErrors.displayOrder) {
                            const newErrors = { ...formErrors };
                            delete newErrors.displayOrder;
                            setFormErrors(newErrors);
                          }
                        }}
                        disabled={formLoading}
                        className={`w-full px-4 py-2.5 font-body text-sm border-2 rounded-lg transition-all duration-200
                          ${
                            formErrors.displayOrder
                              ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                              : "border-gray-200 bg-white focus:border-ibd-navy focus:ring-4 focus:ring-blue-50"
                          }
                          disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                          placeholder:text-gray-400`}
                        placeholder="0"
                        min="0"
                      />
                      {!formErrors.displayOrder && (
                        <p className="font-body text-xs text-gray-500 mt-1.5">
                          Lower appears first
                        </p>
                      )}
                    </div>

                    {/* Active Status */}
                    <div>
                      <label className="block font-body font-bold text-sm text-gray-700 mb-2">
                        Status
                      </label>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                        disabled={formLoading}
                        className={`w-full px-4 py-2.5 font-body font-bold text-sm rounded-lg transition-all duration-200 flex items-center justify-center gap-2
                          ${
                            formData.isActive
                              ? "bg-green-100 text-green-700 hover:bg-green-200 border-2 border-green-300"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200 border-2 border-gray-300"
                          }
                          disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <div
                          className={`w-3 h-3 rounded-full ${formData.isActive ? "bg-green-500" : "bg-gray-400"}`}
                        />
                        {formData.isActive ? "Active" : "Inactive"}
                      </button>
                      <p className="font-body text-xs text-gray-500 mt-1.5">
                        {formData.isActive ? "Visible to customers" : "Hidden from checkout"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    disabled={formLoading}
                    className="flex-1 px-6 py-3 font-body font-bold text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="flex-1 px-6 py-3 font-body font-bold text-sm text-white bg-ibd-navy hover:bg-ibd-dark rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {formLoading ? (
                      <>
                        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Saving...
                      </>
                    ) : (
                      <>
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        {modalMode === "create" ? "Create Method" : "Update Method"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-md w-full"
            >
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-6 h-6 text-red-600"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                    />
                  </svg>
                </div>
                <h3 className="font-heading text-xl text-ibd-dark mb-2">Delete Shipping Method</h3>
                <p className="font-body text-sm text-gray-600 mb-6">
                  Are you sure you want to delete this shipping method? This action cannot be
                  undone. If any orders use this method, deletion will fail.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    className="flex-1 px-4 py-2 font-body font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                    disabled={formLoading}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleDelete(deleteConfirm)}
                    className="flex-1 px-4 py-2 font-body font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                    disabled={formLoading}
                  >
                    {formLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Deleting...
                      </span>
                    ) : (
                      "Delete"
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
