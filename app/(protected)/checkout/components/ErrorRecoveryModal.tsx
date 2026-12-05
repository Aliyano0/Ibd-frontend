/**
 * Error Recovery Modal
 *
 * Displays detailed error information with recovery steps and retry options.
 * Better UX than toast messages for critical checkout failures.
 */

"use client";

import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { useEffect } from "react";

export interface ErrorDetails {
  code?: string;
  recoverySteps?: string[];
  retryable?: boolean;
}

interface ErrorRecoveryModalProps {
  isOpen: boolean;
  error: string;
  errorDetails?: ErrorDetails;
  onClose: () => void;
  onRetry?: () => void;
}

/**
 * Get recovery steps based on error code
 */
function getRecoverySteps(errorCode?: string): string[] {
  switch (errorCode) {
    // The order may have reached the shop: nothing here may lead to a second, different order
    case "NETWORK_ERROR":
      return [
        "Check your internet connection",
        "Press Try Again without changing your order",
        "Still stuck? Message us on WhatsApp before ordering again",
      ];
    case "PRICE_MISMATCH":
      return [
        "Refresh the page to get latest prices",
        "Review your cart for any price changes",
        "Try placing the order again",
      ];
    case "INSUFFICIENT_STOCK":
      return [
        "Remove out-of-stock items from cart",
        "Reduce quantities to available stock",
        "Check back later for restocking",
      ];
    case "PROMO_CODE_EXPIRED":
      return [
        "Remove the expired promo code",
        "Check for new active promo codes",
        "Proceed without promo code",
      ];
    case "CSRF_TOKEN_INVALID":
      return ["Refresh the page", "Clear browser cache and cookies", "Try again"];
    case "EMAIL_ALREADY_EXISTS":
      return [
        "Use a different email address",
        "Login with your existing account",
        "Contact support if you forgot your password",
      ];
    default:
      return [
        "Refresh the page and try again",
        "Clear your cart and re-add items",
        "Contact support if issue persists",
      ];
  }
}

/**
 * Determine if error is retryable
 */
function isRetryable(errorCode?: string): boolean {
  const nonRetryable = [
    "INSUFFICIENT_STOCK",
    "PROMO_CODE_EXPIRED",
    "EMAIL_ALREADY_EXISTS",
    "VALIDATION_ERROR",
  ];
  return !errorCode || !nonRetryable.includes(errorCode);
}

export function ErrorRecoveryModal({
  isOpen,
  error,
  errorDetails,
  onClose,
  onRetry,
}: ErrorRecoveryModalProps) {
  // Auto-populate recovery steps if not provided
  const recoverySteps = errorDetails?.recoverySteps || getRecoverySteps(errorDetails?.code);
  const canRetry = errorDetails?.retryable ?? isRetryable(errorDetails?.code);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Error Icon and Title */}
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-body font-bold text-lg text-ibd-dark mb-1">
                {errorDetails?.code === "NETWORK_ERROR" ? "Connection lost" : "Order Failed"}
              </h3>
              <p className="font-body text-sm text-gray-600">{error}</p>
            </div>
          </div>

          {/* Recovery Steps */}
          {recoverySteps.length > 0 && (
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <p className="font-body text-xs font-bold text-blue-900 mb-2">How to fix:</p>
              <ul className="space-y-1">
                {recoverySteps.map((step, i) => (
                  <li key={i} className="font-body text-xs text-blue-800 flex items-start gap-2">
                    <span className="text-blue-600 shrink-0">•</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            {canRetry && onRetry && (
              <button
                onClick={onRetry}
                className="flex-1 px-4 py-2.5 bg-ibd-navy text-white font-body font-bold text-sm rounded-lg hover:bg-ibd-dark transition-colors"
              >
                Try Again
              </button>
            )}
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-gray-100 text-ibd-dark font-body font-bold text-sm rounded-lg hover:bg-gray-200 transition-colors"
            >
              {canRetry ? "Cancel" : "Close"}
            </button>
          </div>

          {/* Form State Preservation Notice */}
          <p className="mt-3 text-center font-body text-xs text-gray-500">
            Your form data has been preserved
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );

  return createPortal(modalContent, document.body);
}
