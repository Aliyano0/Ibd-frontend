/**
 * Order review and confirmation step
 */

"use client";

import { ORDER_NO_ANSWER } from "@/lib/noAnswer";
import { motion } from "motion/react";
import type { CheckoutFormData } from "../types";

interface ReviewStepProps {
  formData: CheckoutFormData;
  isAuthenticated: boolean;
  isSubmitting: boolean;
  error: string | null;
  shippingMethodName: string;
  onBack: () => void;
  onEditShipping: () => void;
  onEditPayment: () => void;
  onSubmit: () => void;
  /** Why the order cannot be placed right now (prices not confirmed yet, an item gone); null when it can */
  submitBlockedReason?: string | null;
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.18 } },
};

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

export function ReviewStep({
  formData,
  isAuthenticated,
  isSubmitting,
  error,
  shippingMethodName,
  onBack,
  onEditShipping,
  onEditPayment,
  onSubmit,
  submitBlockedReason = null,
}: ReviewStepProps) {
  const { shipping, billing, useSeparateBilling, payment, guest } = formData;

  return (
    <motion.div
      key="review"
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="space-y-5"
    >
      {/* Error Alert */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-red-50 border border-red-200 rounded-xl"
        >
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <div className="flex-1">
              <p className="font-body font-bold text-sm text-red-900 mb-1">
                {error === ORDER_NO_ANSWER ? "Connection lost" : "Order Failed"}
              </p>
              <p className="font-body text-sm text-red-700">{error}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Shipping Address */}
      <div className={sectionCls}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark flex items-center gap-2">
            <StepIcon d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            Shipping Address
          </h2>
          <button
            onClick={onEditShipping}
            className="font-body text-xs text-ibd-navy hover:underline"
          >
            Edit
          </button>
        </div>
        <div className="space-y-1 font-body text-sm text-gray-700">
          <p className="font-bold text-ibd-dark">{shipping.fullName}</p>
          <p>{shipping.address}</p>
          <p>
            {shipping.city}, {shipping.province} {shipping.postalCode}
          </p>
          <p>Pakistan</p>
          <p className="text-gray-500">{shipping.phone}</p>
          <p className="text-gray-500">{shipping.email}</p>
        </div>
      </div>

      {/* Billing Address (if separate) */}
      {useSeparateBilling && billing && (
        <div className={sectionCls}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark flex items-center gap-2">
              <StepIcon d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
              Billing Address
            </h2>
            <button
              onClick={onEditShipping}
              className="font-body text-xs text-ibd-navy hover:underline"
            >
              Edit
            </button>
          </div>
          <div className="space-y-1 font-body text-sm text-gray-700">
            <p className="font-bold text-ibd-dark">{billing.fullName}</p>
            <p>{billing.address}</p>
            <p>
              {billing.city}, {billing.province} {billing.postalCode}
            </p>
            <p>Pakistan</p>
            <p className="text-gray-500">{billing.phone}</p>
          </div>
        </div>
      )}

      {/* Shipping Method */}
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          Shipping Method
        </h2>
        <p className="font-body text-sm text-gray-700">{shippingMethodName}</p>
      </div>

      {/* Payment Method */}
      <div className={sectionCls}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark flex items-center gap-2">
            <StepIcon d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
            Payment Method
          </h2>
          <button
            onClick={onEditPayment}
            className="font-body text-xs text-ibd-navy hover:underline"
          >
            Edit
          </button>
        </div>
        <p className="font-body text-sm text-gray-700">
          {payment.method === "cod"
            ? "Cash on Delivery"
            : payment.method === "bank_transfer"
              ? "Bank Transfer"
              : "Pay Online (Card / Wallet)"}
        </p>
        {payment.method === "xpay" && (
          <p className="font-body text-xs text-gray-500 mt-1.5">
            You&apos;ll enter your card or wallet details on the next step — you won&apos;t leave
            this page.
          </p>
        )}
      </div>

      {/* Guest Account Creation */}
      {!isAuthenticated && guest.createAccount && (
        <div className={sectionCls}>
          <div className="flex items-center gap-2 text-green-600">
            <svg
              className="w-5 h-5"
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
            <p className="font-body text-sm font-bold">Account will be created with this order</p>
          </div>
        </div>
      )}

      {submitBlockedReason && (
        <p role="status" className="mb-3 font-body text-xs text-amber-900">
          {submitBlockedReason}
        </p>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onBack}
          disabled={isSubmitting}
          className="px-6 py-3 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all disabled:opacity-50 flex items-center gap-2"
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
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
          Back to Payment
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onSubmit}
          disabled={isSubmitting || !!submitBlockedReason}
          className="px-8 py-3 bg-green-600 text-white font-body font-bold text-sm rounded-xl hover:bg-green-700 transition-all disabled:opacity-70 flex items-center gap-2"
        >
          {isSubmitting ? (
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
              {payment.method === "xpay" ? "Creating order…" : "Placing Order..."}
            </>
          ) : (
            <>
              {payment.method === "xpay" ? "Continue to Payment" : "Place Order"}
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
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
