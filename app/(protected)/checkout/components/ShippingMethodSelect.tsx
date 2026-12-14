/**
 * Shipping method selection component
 */

"use client";

import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { motion } from "motion/react";
import { formatRs } from "@/lib/shipping";
import type { ShippingMethod } from "@/types/api";

interface ShippingMethodSelectProps {
  methods: ShippingMethod[];
  /** Delivery is priced by region and no province is chosen yet (spec 060) */
  deliveryPending?: boolean;
  selectedId: string;
  loading: boolean;
  error: string | null;
  onSelect: (id: string) => void;
  subtotal?: number;
  currentShippingCost?: number;
}

const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";

function StepIcon({ d }: { d: string }) {
  return (
    <svg
      className="w-4 h-4 text-ibd-navy"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export function ShippingMethodSelect({
  methods,
  deliveryPending = false,
  selectedId,
  loading,
  error,
  onSelect,
  subtotal = 0,
  currentShippingCost = 0,
}: ShippingMethodSelectProps) {
  if (loading) {
    return (
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          Shipping Method
        </h2>
        <SkeletonRegion label="Loading shipping methods" className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </SkeletonRegion>
      </div>
    );
  }

  if (error) {
    return (
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          Shipping Method
        </h2>
        <div className="text-center py-8">
          <p className="font-body text-sm text-red-500">{error}</p>
        </div>
      </div>
    );
  }

  if (methods.length === 0) {
    return (
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          Shipping Method
        </h2>
        <div className="text-center py-8">
          <p className="font-body text-sm text-gray-500">
            {deliveryPending
              ? "Select a province first to see delivery options and charges."
              : "No shipping methods available"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={sectionCls}>
      <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
        <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
        Shipping Method
      </h2>

      <div className="space-y-2.5">
        {methods.map((method) => {
          // Calculate cost for this method based on subtotal
          const isSelected = selectedId === method.id;
          let displayCost = method.baseCost;
          let isFree = false;
          let showConditionalInfo = false;

          if (method.freeShippingThreshold) {
            showConditionalInfo = true;
            if (subtotal >= method.freeShippingThreshold) {
              displayCost = 0;
              isFree = true;
            } else {
              displayCost = method.conditionalCost ?? method.baseCost;
            }
          }

          // Use actual current cost if this is selected method
          if (isSelected && currentShippingCost !== undefined) {
            displayCost = currentShippingCost;
            isFree = currentShippingCost === 0;
          }

          return (
            <motion.label
              key={method.id}
              whileHover={{ scale: 1.01 }}
              onClick={() => onSelect(method.id)}
              className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                isSelected
                  ? "border-ibd-navy bg-ibd-navy/5"
                  : "border-gray-100 hover:border-gray-200"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all mt-0.5 ${
                  isSelected ? "border-ibd-navy" : "border-gray-300"
                }`}
              >
                {isSelected && <div className="w-2 h-2 rounded-full bg-ibd-navy" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-body font-bold text-sm text-ibd-dark">{method.name}</span>
                  <span
                    className={`font-body font-bold text-sm ${isFree ? "text-green-600" : "text-ibd-navy"}`}
                  >
                    {isFree ? (
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Free
                      </span>
                    ) : (
                      formatRs(displayCost)
                    )}
                  </span>
                </div>
                <span className="font-body text-xs text-gray-400 block mb-1">
                  {method.duration}
                </span>

                {/* Conditional Pricing Info */}
                {showConditionalInfo && (
                  <div
                    className={`mt-2 p-2 rounded-lg ${isSelected ? "bg-blue-50 border border-blue-200" : "bg-gray-50 border border-gray-200"}`}
                  >
                    <div className="flex items-start gap-1.5">
                      <svg
                        className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5"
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
                      <p className="font-body text-xs text-gray-700 leading-relaxed">
                        {isFree ? (
                          <span className="text-green-700 font-bold">
                            Free shipping unlocked! 🎉
                          </span>
                        ) : (
                          <>
                            {formatRs(method.conditionalCost ?? method.baseCost)} below{" "}
                            {formatRs(method.freeShippingThreshold!)}, then{" "}
                            <span className="font-bold text-green-700">FREE</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                )}

                {method.description &&
                  !showConditionalInfo &&
                  !method.description
                    .toLowerCase()
                    .includes((method.duration ?? "").toLowerCase()) && (
                    <span className="font-body text-xs text-gray-500 block mt-1">
                      {method.description}
                    </span>
                  )}
              </div>
            </motion.label>
          );
        })}
      </div>
    </div>
  );
}
