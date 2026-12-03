/**
 * Promo code input and validation component
 */

"use client";

import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "motion/react";
import { promoOffText } from "@/lib/basketQuote";
import { PromoBeatenNote } from "@/components/cart/PricingNotices";
import { useCartStore } from "@/store/useCartStore";
import type { CartPricing } from "@/hooks/useCartPricing";

/**
 * The code goes through the basket quote (spec 054 FE 4b): the answer says applied, refused, or not used because
 * spend and save saves more. There is no separate validation call.
 */
interface PromoCodeInputProps {
  pricing: CartPricing;
}

const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";

export function PromoCodeInput({ pricing }: PromoCodeInputProps) {
  const { isHydrated } = useCartStore();
  const [input, setInput] = useState("");
  const promo = pricing.quote?.promo;
  const isValidating = pricing.applying;
  const error = pricing.promoMessage;

  // Don't render until cart store is hydrated to prevent flash of empty state
  if (!isHydrated) {
    return (
      <div className={sectionCls}>
        <Skeleton className="h-20 w-full rounded-lg bg-gray-100" />
      </div>
    );
  }

  const handleApply = () => {
    if (!input.trim() || isValidating) return;
    pricing.applyPromo(input);
  };

  const remove = () => {
    pricing.removePromo();
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleApply();
    }
  };

  return (
    <div className={sectionCls}>
      <h3 className="font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-3">
        Promo Code
      </h3>

      {promo?.status === "applied" ? (
        // Applied promo display
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-xl"
        >
          <div className="flex items-center gap-2">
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
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="font-body text-sm font-bold text-green-900">{promo.code}</p>
              <p className="font-body text-xs text-green-700">{promoOffText(promo)}</p>
            </div>
          </div>
          <button
            onClick={remove}
            className="text-green-700 hover:text-green-900 transition-colors"
            aria-label="Remove promo code"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </motion.div>
      ) : (
        // Promo code input
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value.toUpperCase())}
              onKeyDown={handleKeyDown}
              placeholder="Enter promo code"
              disabled={isValidating}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleApply}
              disabled={!input.trim() || isValidating}
              className="px-4 py-2 bg-ibd-navy text-white font-body font-bold text-sm rounded-lg hover:bg-ibd-navy/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            >
              {isValidating ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span className="hidden sm:inline">Checking...</span>
                </>
              ) : (
                "Apply"
              )}
            </motion.button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="font-body text-xs text-red-500 flex items-center gap-1"
              >
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                {error}
              </motion.p>
            )}
          </AnimatePresence>
          <PromoBeatenNote promo={promo} onRemove={remove} />
        </div>
      )}
    </div>
  );
}
