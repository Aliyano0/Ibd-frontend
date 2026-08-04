"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { getAllShippingMethodsAdmin } from "@/app/actions/adminShipping";
import type { ShippingMethod } from "@/types/api";

export default function AdminShippingMethodsPage() {
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchShippingMethods();
  }, []);

  const fetchShippingMethods = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getAllShippingMethodsAdmin();
      if (response.success && response.data) {
        setShippingMethods(response.data.shippingMethods);
      } else {
        setError(response.message || "Failed to load shipping methods");
      }
    } catch (err) {
      setError("Failed to load shipping methods");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-jacquesShadow text-3xl text-ibd-dark uppercase tracking-widest">
            Shipping Methods
          </h1>
          <p className="font-jaldi text-sm text-gray-500 mt-1">
            View shipping methods and delivery options
          </p>
        </div>
        {/* Note: Add button disabled until backend CRUD endpoints are implemented */}
        <button
          disabled
          className="btn-primary flex items-center gap-2 opacity-50 cursor-not-allowed"
          title="Backend CRUD endpoints required"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Method (Coming Soon)
        </button>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="font-jaldi font-bold text-sm text-blue-900">Read-Only Mode</p>
            <p className="font-jaldi text-sm text-blue-800 mt-1">
              Full CRUD operations (create, update, delete) will be available once backend endpoints are implemented.
              Currently showing active shipping methods from the database.
            </p>
          </div>
        </div>
      </div>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl font-jaldi text-sm"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shipping Methods List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block w-8 h-8 border-4 border-ibd-navy border-t-transparent rounded-full animate-spin" />
        </div>
      ) : shippingMethods.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <p className="font-jaldi text-gray-500">No shipping methods found.</p>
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
                  <h3 className="font-jaldi font-bold text-lg text-ibd-dark mb-1">
                    {method.name}
                  </h3>
                  <p className="font-jaldi text-xs uppercase tracking-wider text-gray-500">
                    {method.code}
                  </p>
                </div>
                {method.isActive !== false && (
                  <span className="inline-flex px-2.5 py-1 rounded-full font-jaldi text-xs font-bold bg-green-100 text-green-700">
                    Active
                  </span>
                )}
              </div>

              {/* Description */}
              {method.description && (
                <p className="font-jaldi text-sm text-gray-600 mb-4">
                  {method.description}
                </p>
              )}

              {/* Details */}
              <div className="space-y-3">
                {/* Duration */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-jaldi text-xs text-gray-500">Duration</p>
                    <p className="font-jaldi font-bold text-sm text-gray-700">{method.duration}</p>
                  </div>
                </div>

                {/* Base Cost */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-jaldi text-xs text-gray-500">Base Cost</p>
                    <p className="font-jaldi font-bold text-sm text-ibd-navy">
                      {method.baseCost === 0 ? "Free" : `Rs. ${method.baseCost.toLocaleString()}`}
                    </p>
                  </div>
                </div>

                {/* Display Order */}
                {method.displayOrder !== undefined && method.displayOrder !== null && (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-jaldi text-xs text-gray-500">Display Order</p>
                      <p className="font-jaldi font-bold text-sm text-gray-700">{method.displayOrder}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-6 pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between text-xs font-jaldi text-gray-400">
                  <span>ID: {method.id.slice(0, 8)}...</span>
                  {method.createdAt && (
                    <span>Created: {new Date(method.createdAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Backend Implementation Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <svg className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <div>
            <h3 className="font-jaldi font-bold text-sm text-amber-900 mb-2">
              Backend Development Required
            </h3>
            <p className="font-jaldi text-sm text-amber-800 mb-3">
              To enable full management of shipping methods, the following backend endpoints need to be implemented:
            </p>
            <ul className="space-y-1 font-jaldi text-sm text-amber-800">
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span><code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">POST /api/v1/admin/shipping-methods</code> - Create new method</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span><code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">PUT /api/v1/admin/shipping-methods/:id</code> - Update method</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-600 mt-1">•</span>
                <span><code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">DELETE /api/v1/admin/shipping-methods/:id</code> - Delete method</span>
              </li>
            </ul>
            <p className="font-jaldi text-sm text-amber-800 mt-3">
              See <code className="bg-amber-100 px-1.5 py-0.5 rounded text-xs">ibd-backend/specs/016-order-total-validation-system.md</code> for implementation details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
