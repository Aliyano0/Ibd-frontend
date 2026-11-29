"use client";

import { motion } from "motion/react";
import { formatRs } from "@/lib/shipping";

interface FreeShippingProgressProps {
  threshold: number;
  remaining: number;
  isEligible: boolean;
  percentage: number;
  methodName?: string;
}

export function FreeShippingProgress({
  threshold,
  remaining,
  isEligible,
  percentage,
  methodName = "this method",
}: FreeShippingProgressProps) {
  return (
    <div className="bg-linear-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4 mb-6">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
          {isEligible ? (
            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
          ) : (
            <svg
              className="w-5 h-5 text-green-600"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
              />
            </svg>
          )}
        </div>
        <div className="flex-1">
          {isEligible ? (
            <div>
              <p className="font-body font-bold text-sm text-green-900 mb-1">
                🎉 Free Shipping Unlocked!
              </p>
              <p className="font-body text-xs text-green-700 leading-relaxed">
                Your order qualifies for free shipping with {methodName}
              </p>
            </div>
          ) : (
            <div>
              <p className="font-body font-bold text-sm text-green-900 mb-1">
                Add {formatRs(remaining)} for Free Shipping
              </p>
              <p className="font-body text-xs text-green-700 leading-relaxed">
                Spend {formatRs(threshold)} or more to get free delivery
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative">
        <div className="w-full h-3 bg-white rounded-full overflow-hidden shadow-inner">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className={`h-full rounded-full ${
              isEligible
                ? "bg-linear-to-r from-green-400 to-green-500"
                : "bg-linear-to-r from-green-300 to-green-400"
            }`}
          />
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="font-body text-xs text-green-700 font-bold">Rs. 0</span>
          <span className="font-body text-xs text-green-900 font-bold">
            {isEligible ? "✓" : `${Math.round(percentage)}%`}
          </span>
          <span className="font-body text-xs text-green-700 font-bold">{formatRs(threshold)}</span>
        </div>
      </div>
    </div>
  );
}
