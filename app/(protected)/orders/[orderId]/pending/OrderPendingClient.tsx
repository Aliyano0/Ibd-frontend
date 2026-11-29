"use client";

/**
 * Order Pending Verification client (Spec 039 — Feature 4)
 * Success checkmark animation, copyable order number, receipt status,
 * 24h verification expectation, "what happens next", and CTAs.
 * Centered responsive card: max-w-md mobile / max-w-lg desktop.
 */

import { formatRs } from "@/lib/shipping";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

const ACCOUNT_LABELS: Record<string, string> = {
  bank: "Bank Account",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
  nayapay: "Nayapay",
};

interface OrderPendingClientProps {
  orderId: string;
  orderNumber: string;
  /** Short number shown to the customer (spec 046) */
  displayNumber?: string;
  account: string;
  total: string;
}

export function OrderPendingClient({
  orderNumber,
  displayNumber,
  account,
  total,
}: OrderPendingClientProps) {
  const shownNumber = displayNumber || orderNumber;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shownNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — no-op
    }
  };

  const accountLabel = ACCOUNT_LABELS[account] ?? "Bank / Mobile Wallet";

  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md lg:max-w-lg bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10 text-center"
      >
        {/* Success checkmark animation */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.15 }}
          className="w-20 h-20 mx-auto mb-5 rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center"
        >
          <motion.svg
            className="w-10 h-10 text-green-600"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
          >
            <motion.path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            />
          </motion.svg>
        </motion.div>

        <h1 className="font-heading text-2xl sm:text-3xl text-ibd-dark mb-2">
          Order Placed — Pending Verification
        </h1>
        <p className="font-body text-sm text-gray-500 mb-6">
          Thank you! We&apos;ve received your transfer receipt and your order is now awaiting
          payment verification.
        </p>

        {/* Order number — prominent, copyable */}
        <div className="bg-ibd-cream/60 border border-gray-100 rounded-xl p-4 mb-4">
          <p className="font-body text-xs uppercase tracking-widest text-gray-400 mb-1">
            Order Number
          </p>
          <div className="flex items-center justify-center gap-3">
            <p className="font-heading text-xl text-ibd-navy">{shownNumber || "—"}</p>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy order number"
              className={`font-body text-xs font-bold px-3 min-h-8 rounded-lg transition-all ${
                copied
                  ? "bg-green-100 text-green-700"
                  : "bg-white border border-gray-200 text-gray-600 hover:text-ibd-navy hover:border-ibd-navy/40"
              }`}
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>

        {/* Payment summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-left">
          <div className="bg-gray-50 rounded-xl p-3.5">
            <p className="font-body text-xs uppercase tracking-widest text-gray-400 mb-1">
              Payment Method
            </p>
            <p className="font-body font-bold text-sm text-ibd-dark">Bank Transfer</p>
            <p className="font-body text-xs text-gray-500">via {accountLabel}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3.5">
            <p className="font-body text-xs uppercase tracking-widest text-gray-400 mb-1">Amount</p>
            <p className="font-body font-bold text-sm text-ibd-dark">
              {total ? formatRs(Number(total)) : "—"}
            </p>
          </div>
        </div>

        {/* Receipt status */}
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-100 rounded-full mb-6">
          <svg
            className="w-4 h-4 text-green-600"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          <span className="font-body text-xs font-bold text-green-700">Receipt Uploaded ✓</span>
        </div>

        {/* What happens next */}
        <div className="text-left bg-blue-50/60 border border-blue-100 rounded-xl p-4 mb-6">
          <p className="font-body font-bold text-xs uppercase tracking-widest text-blue-900 mb-2">
            What happens next?
          </p>
          <ol className="font-body text-xs text-blue-800 space-y-1.5 list-decimal list-inside">
            <li>We verify your payment receipt — usually within 24 hours.</li>
            <li>You get an email as soon as your payment is confirmed.</li>
            <li>Track your order anytime from your profile orders.</li>
          </ol>
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/user/orders"
            className="flex-1 px-6 py-3 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-navy/90 transition-all text-center"
          >
            View Order Status
          </Link>
          <Link
            href="/"
            className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all text-center"
          >
            Continue Shopping
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
