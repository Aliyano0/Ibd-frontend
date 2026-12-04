/**
 * Draft resume banners (Spec 039 — Feature 8)
 *
 * Two states:
 *  - Expired / invalid resume link (404/410) → "This checkout link has expired"
 *    banner with a "Start Fresh Checkout" button that clears the resume param.
 *  - Successful resume with a change report → dismissible banner listing price
 *    updates, auto-removed out-of-stock items, promo and shipping changes.
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ResumeNotice } from "../hooks/useDraftOrder";

interface ResumeExpiredBannerProps {
  message: string;
  /**
   * Heading — defaults to the expired-link copy. The "nothing left to restore"
   * case (every item out of stock) reuses the same panel with a different title.
   */
  title?: string;
  /** Button label — defaults to "Start Fresh Checkout" */
  actionLabel?: string;
  onStartFresh: () => void;
}

export function ResumeExpiredBanner({
  message,
  title = "This checkout link has expired",
  actionLabel = "Start Fresh Checkout",
  onStartFresh,
}: ResumeExpiredBannerProps) {
  return (
    <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl sm:rounded-2xl p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <svg
          className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
          />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="font-body font-bold text-sm text-amber-900 mb-1">{title}</p>
          <p className="font-body text-xs text-amber-800 mb-3">{message}</p>
          <button
            type="button"
            onClick={onStartFresh}
            className="px-4 py-2 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const NOTICE_STYLES: Record<ResumeNotice["kind"], { label: string; classes: string }> = {
  price: { label: "Price updated", classes: "text-blue-800" },
  stock: { label: "Stock changed", classes: "text-amber-800" },
  unavailable: { label: "Item removed", classes: "text-red-800" },
  promo: { label: "Promo code", classes: "text-amber-800" },
  shipping: { label: "Shipping", classes: "text-amber-800" },
  cart: { label: "Your cart", classes: "text-amber-800" },
};

interface ResumeChangesBannerProps {
  notices: ResumeNotice[];
  onDismiss: () => void;
}

export function ResumeChangesBanner({ notices, onDismiss }: ResumeChangesBannerProps) {
  return (
    <AnimatePresence>
      {notices.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="mb-5 bg-blue-50 border border-blue-200 rounded-xl sm:rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-blue-600 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
              />
            </svg>
            <div className="min-w-0 flex-1">
              <p className="font-body font-bold text-sm text-blue-900 mb-2">
                Your saved checkout was restored with a few updates
              </p>
              <ul className="space-y-1">
                {notices.map((notice) => (
                  <li
                    key={notice.message}
                    className={`font-body text-xs ${NOTICE_STYLES[notice.kind].classes}`}
                  >
                    <span className="font-bold">{NOTICE_STYLES[notice.kind].label}:</span>{" "}
                    {notice.message}
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss"
              className="p-1 text-blue-400 hover:text-blue-600 rounded-lg transition-all shrink-0"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
