"use client";

import { thrownFields } from "@/lib/errors";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { formatRs } from "@/lib/shipping";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  getAllPromoCodes,
  createPromoCode,
  updatePromoCode,
  deletePromoCode,
  getPromoCodeStats,
  type PromoCode,
  type CreatePromoCodeData,
  type PromoCodeStats,
} from "@/app/actions/adminPromo";

export const dynamic = "force-dynamic";

export default function AdminPromoCodesPage() {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Stats modal
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [selectedStats, setSelectedStats] = useState<PromoCodeStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState<CreatePromoCodeData>({
    code: "",
    discountType: "PERCENTAGE",
    discountValue: 0,
    maxDiscount: undefined,
    minOrderValue: undefined,
    usageLimit: undefined,
    perUserLimit: undefined,
    startDate: new Date().toISOString().split("T")[0],
    endDate: undefined,
    isActive: true,
  });

  const fetchPromoCodes = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAllPromoCodes();
      if (response.success && response.data) {
        setPromoCodes(response.data.promoCodes);
      } else {
        setError(response.message || "Failed to load promo codes");
      }
    } catch {
      setError("Failed to load promo codes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    fetchPromoCodes();
  }, [fetchPromoCodes]);

  const handleOpenModal = (promo?: PromoCode) => {
    if (promo) {
      setEditingPromo(promo);
      setFormData({
        code: promo.code,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        maxDiscount: promo.maxDiscount || undefined,
        minOrderValue: promo.minOrderValue || undefined,
        usageLimit: promo.usageLimit || undefined,
        perUserLimit: promo.perUserLimit || undefined,
        startDate: promo.startDate
          ? promo.startDate.split("T")[0]
          : new Date().toISOString().split("T")[0],
        endDate: promo.endDate ? promo.endDate.split("T")[0] : undefined,
        isActive: promo.isActive,
      });
    } else {
      setEditingPromo(null);
      setFormData({
        code: "",
        discountType: "PERCENTAGE",
        discountValue: 0,
        maxDiscount: undefined,
        minOrderValue: undefined,
        usageLimit: undefined,
        perUserLimit: undefined,
        startDate: new Date().toISOString().split("T")[0],
        endDate: undefined,
        isActive: true,
      });
    }
    setIsModalOpen(true);
    setError("");
    setSuccess("");
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPromo(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setError("");

    try {
      const promoData: CreatePromoCodeData = {
        code: formData.code.toUpperCase().trim(),
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : undefined,
        minOrderValue: formData.minOrderValue ? Number(formData.minOrderValue) : undefined,
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : undefined,
        perUserLimit: formData.perUserLimit ? Number(formData.perUserLimit) : undefined,
        startDate: new Date(formData.startDate + "T00:00:00.000Z").toISOString(),
        endDate: formData.endDate
          ? new Date(formData.endDate + "T23:59:59.999Z").toISOString()
          : undefined,
        isActive: formData.isActive,
      };

      const response = editingPromo
        ? await updatePromoCode(editingPromo.id, promoData)
        : await createPromoCode(promoData);

      if (response.success) {
        setSuccess(
          editingPromo ? "Promo code updated successfully" : "Promo code created successfully",
        );
        handleCloseModal();
        fetchPromoCodes();
      } else {
        setError(response.message || "Failed to save promo code");
      }
    } catch (err) {
      setError(thrownFields(err).message || "An error occurred");
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this promo code?")) return;

    try {
      const response = await deletePromoCode(id);
      if (response.success) {
        setSuccess("Promo code deleted successfully");
        fetchPromoCodes();
      } else {
        setError(response.message || "Failed to delete promo code");
      }
    } catch {
      setError("Failed to delete promo code");
    }
  };

  const handleViewStats = async (promo: PromoCode) => {
    setStatsLoading(true);
    setStatsModalOpen(true);
    setSelectedStats(null);

    try {
      const response = await getPromoCodeStats(promo.id);
      if (response.success && response.data) {
        setSelectedStats(response.data);
      } else {
        setError(response.message || "Failed to load stats");
      }
    } catch {
      setError("Failed to load stats");
    } finally {
      setStatsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl text-ibd-dark">Promo Codes</h1>
          <p className="font-body text-sm text-gray-500 mt-1">
            Manage discount codes and promotions
          </p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn-primary flex items-center gap-2">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Promo Code
        </button>
      </div>

      {/* Success/Error Messages */}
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

      {/* Promo Codes List */}
      {loading ? (
        <AdminCardListSkeleton label="Loading promo codes" rows={3} />
      ) : promoCodes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <p className="font-body text-gray-500">
            No promo codes found. Create one to get started.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left font-body font-bold text-xs uppercase tracking-wider text-gray-500">
                    Code
                  </th>
                  <th className="px-6 py-4 text-left font-body font-bold text-xs uppercase tracking-wider text-gray-500">
                    Discount
                  </th>
                  <th className="px-6 py-4 text-left font-body font-bold text-xs uppercase tracking-wider text-gray-500">
                    Usage
                  </th>
                  <th className="px-6 py-4 text-left font-body font-bold text-xs uppercase tracking-wider text-gray-500">
                    Valid Period
                  </th>
                  <th className="px-6 py-4 text-left font-body font-bold text-xs uppercase tracking-wider text-gray-500">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right font-body font-bold text-xs uppercase tracking-wider text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {promoCodes.map((promo) => (
                  <tr key={promo.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-body font-bold text-sm text-ibd-dark">{promo.code}</p>
                        {promo.minOrderValue && (
                          <p className="font-body text-xs text-gray-500">
                            Min: {formatRs(promo.minOrderValue)}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-body text-sm text-gray-700">
                          {promo.discountType === "PERCENTAGE"
                            ? `${promo.discountValue}% off`
                            : `${formatRs(promo.discountValue)} off`}
                        </p>
                        {promo.maxDiscount && (
                          <p className="font-body text-xs text-gray-500">
                            Max: {formatRs(promo.maxDiscount)}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-body text-sm text-gray-700">
                          {promo.usageCount} / {promo.usageLimit || "∞"}
                        </p>
                        {promo.perUserLimit && (
                          <p className="font-body text-xs text-gray-500">
                            {promo.perUserLimit} per user
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-body text-xs text-gray-600">
                        {new Date(promo.startDate).toLocaleDateString()}
                      </p>
                      {promo.endDate && (
                        <p className="font-body text-xs text-gray-600">
                          to {new Date(promo.endDate).toLocaleDateString()}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full font-body text-xs font-bold ${
                          promo.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {promo.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleViewStats(promo)}
                          className="p-2 hover:bg-blue-50 rounded-lg text-blue-600 transition-colors"
                          title="View Stats"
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
                              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleOpenModal(promo)}
                          className="p-2 hover:bg-ibd-cream rounded-lg text-ibd-navy transition-colors"
                          title="Edit"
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
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(promo.id)}
                          className="p-2 hover:bg-red-50 rounded-lg text-red-600 transition-colors"
                          title="Delete"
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
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseModal}
              className="fixed inset-0 bg-black/50 z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-100">
                  <h2 className="font-body font-bold text-xl text-ibd-dark">
                    {editingPromo ? "Edit Promo Code" : "Add Promo Code"}
                  </h2>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                  {/* Code */}
                  <div>
                    <label
                      htmlFor="page-promo-code"
                      className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                    >
                      Promo Code *
                    </label>
                    <input
                      id="page-promo-code"
                      type="text"
                      value={formData.code}
                      onChange={(e) =>
                        setFormData({ ...formData, code: e.target.value.toUpperCase() })
                      }
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                      placeholder="e.g., SAVE20"
                      required
                    />
                  </div>

                  {/* Discount Type & Value */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="page-discount-type"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Discount Type *
                      </label>
                      <select
                        id="page-discount-type"
                        value={formData.discountType}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            discountType: e.target.value as typeof formData.discountType,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                      >
                        <option value="PERCENTAGE">Percentage</option>
                        <option value="FIXED_AMOUNT">Fixed Amount</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="page-discount-value"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Discount Value *
                      </label>
                      <input
                        id="page-discount-value"
                        type="number"
                        value={formData.discountValue}
                        onChange={(e) =>
                          setFormData({ ...formData, discountValue: Number(e.target.value) })
                        }
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                        placeholder={
                          formData.discountType === "PERCENTAGE" ? "e.g., 20" : "e.g., 500"
                        }
                        min="0"
                        required
                      />
                    </div>
                  </div>

                  {/* Max Discount & Min Order */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="page-max-discount-rs"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Max Discount (Rs.)
                      </label>
                      <input
                        id="page-max-discount-rs"
                        type="number"
                        value={formData.maxDiscount || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            maxDiscount: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                        placeholder="Optional"
                        min="0"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="page-min-order-value-rs"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Min Order Value (Rs.)
                      </label>
                      <input
                        id="page-min-order-value-rs"
                        type="number"
                        value={formData.minOrderValue || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            minOrderValue: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                        placeholder="Optional"
                        min="0"
                      />
                    </div>
                  </div>

                  {/* Usage Limits */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="page-total-usage-limit"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Total Usage Limit
                      </label>
                      <input
                        id="page-total-usage-limit"
                        type="number"
                        value={formData.usageLimit || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            usageLimit: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                        placeholder="Unlimited"
                        min="0"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="page-per-user-limit"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Per User Limit
                      </label>
                      <input
                        id="page-per-user-limit"
                        type="number"
                        value={formData.perUserLimit || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            perUserLimit: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                        placeholder="Unlimited"
                        min="0"
                      />
                    </div>
                  </div>

                  {/* Valid Period */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="page-valid-from"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Valid From *
                      </label>
                      <input
                        id="page-valid-from"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="page-valid-until"
                        className="block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2"
                      >
                        Valid Until
                      </label>
                      <input
                        id="page-valid-until"
                        type="date"
                        value={formData.endDate || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, endDate: e.target.value || undefined })
                        }
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
                      />
                    </div>
                  </div>

                  {/* Active Status */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
                    />
                    <label
                      htmlFor="isActive"
                      className="font-body text-sm text-gray-700 cursor-pointer"
                    >
                      Active (users can use this promo code)
                    </label>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="px-4 py-2.5 font-body text-sm text-gray-600 hover:text-gray-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={modalLoading}
                      className="btn-primary disabled:opacity-50"
                    >
                      {modalLoading ? "Saving..." : editingPromo ? "Update" : "Create"}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Stats Modal */}
      <AnimatePresence>
        {statsModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setStatsModalOpen(false)}
              className="fixed inset-0 bg-black/50 z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl shadow-xl max-w-md w-full">
                <div className="p-6 border-b border-gray-100">
                  <h2 className="font-body font-bold text-xl text-ibd-dark">
                    Promo Code Statistics
                  </h2>
                </div>

                <div className="p-6">
                  {statsLoading ? (
                    <div className="text-center py-8">
                      <div className="inline-block w-8 h-8 border-4 border-ibd-navy border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : selectedStats ? (
                    <div className="space-y-4">
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="font-body text-xs uppercase tracking-wider text-gray-500 mb-1">
                          Total Orders
                        </p>
                        <p className="font-body font-bold text-2xl text-ibd-dark">
                          {selectedStats.totalOrders ?? 0}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="font-body text-xs uppercase tracking-wider text-gray-500 mb-1">
                          Total Discount Given
                        </p>
                        <p className="font-body font-bold text-2xl text-ibd-dark">
                          {formatRs(selectedStats.totalDiscount ?? 0)}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="font-body text-xs uppercase tracking-wider text-gray-500 mb-1">
                          Average Order Value
                        </p>
                        <p className="font-body font-bold text-2xl text-ibd-dark">
                          {formatRs(selectedStats.averageOrderValue ?? 0)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 font-body text-sm py-8">
                      No stats available
                    </p>
                  )}
                </div>

                <div className="p-6 border-t border-gray-100">
                  <button onClick={() => setStatsModalOpen(false)} className="w-full btn-primary">
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
