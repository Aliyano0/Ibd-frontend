/**
 * Order success confirmation screen
 */

"use client";

import { motion } from "motion/react";
import { formatRs } from "@/lib/shipping";
import Link from "next/link";

interface OrderSuccessProps {
  orderNumber: string;
  /** Short number shown to the customer; falls back to `orderNumber` for old orders */
  displayNumber?: string | null;
  isAuthenticated: boolean;
  /** Snapshot captured at submit time (cart is cleared by the time this renders) */
  shippingName?: string | null;
  deliveryEstimate?: string | null;
  orderTotal?: number | null;
  /** The address of an account made with this order */
  accountEmail?: string | null;
}

export function OrderSuccess({
  orderNumber,
  displayNumber,
  isAuthenticated,
  shippingName,
  deliveryEstimate,
  orderTotal,
  accountEmail,
}: OrderSuccessProps) {
  return (
    <div className="min-h-screen bg-ibd-cream">
      <div className="max-w-2xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center"
        >
          {/* Success Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <svg
              className="w-10 h-10 text-green-600"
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
          </motion.div>

          {/* Success Message */}
          <h1 className="font-heading text-3xl text-ibd-navy mb-3">Order Placed Successfully!</h1>
          <p className="font-body text-gray-600 mb-8">
            Thank you for your order. We'll send you a confirmation email shortly.
          </p>

          {/* Order Number */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6">
            <p className="font-body text-xs uppercase tracking-widest text-gray-500 mb-1">
              Order Number
            </p>
            <p className="font-body text-2xl font-bold text-ibd-dark">
              {displayNumber || orderNumber}
            </p>
            {orderTotal != null && (
              <p className="font-body text-sm text-gray-600 mt-2">
                Total: <span className="font-bold text-ibd-navy">{formatRs(orderTotal)}</span>
              </p>
            )}
          </div>

          {/* Delivery Estimate — reflects the shipping method chosen at checkout */}
          {deliveryEstimate && (
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 mb-8 flex items-start gap-3 text-left">
              <svg
                className="w-5 h-5 text-green-600 shrink-0 mt-0.5"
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
                <p className="font-body text-sm font-bold text-green-900 mb-1">
                  Estimated Delivery
                </p>
                <p className="font-body text-sm text-green-700">
                  {shippingName ? `${shippingName}: ` : ""}
                  {deliveryEstimate}
                </p>
              </div>
            </div>
          )}

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-8 text-left">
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
              <div>
                <p className="font-body text-sm font-bold text-blue-900 mb-1">What happens next?</p>
                <ul className="font-body text-sm text-blue-700 space-y-1">
                  <li>• You'll receive a confirmation email with order details</li>
                  {accountEmail && (
                    <li className="break-words">
                      • Your account is ready. To sign in, first open the link we emailed to{" "}
                      <strong>{accountEmail}</strong>
                    </li>
                  )}
                  <li>
                    •{" "}
                    {deliveryEstimate
                      ? `Your order is expected to arrive in ${deliveryEstimate}`
                      : "We'll process and ship your order within 1-2 business days"}
                  </li>
                  <li>
                    • Track your order status{" "}
                    {isAuthenticated ? "in your account" : "using the order number above"}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {isAuthenticated ? (
              <Link
                href="/user/orders"
                className="px-6 py-3 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-navy/90 transition-all"
              >
                View My Orders
              </Link>
            ) : (
              <Link
                href={`/track-order?orderNumber=${encodeURIComponent(displayNumber || orderNumber)}`}
                className="px-6 py-3 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-navy/90 transition-all"
              >
                Track Order
              </Link>
            )}
            <Link
              href="/products"
              className="px-6 py-3 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all"
            >
              Continue Shopping
            </Link>
          </div>
        </motion.div>

        {/* Support */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center mt-8"
        >
          <p className="font-body text-sm text-gray-600">
            Need help?{" "}
            {/* Was href="/contact", which does not exist — every order-confirmation page
                404'd on it (Next's RSC prefetch surfaced it as
                `GET /contact?_rsc=… 404` during the FE-12 run). There is no /contact
                route in this app; support is reached the same way the footer does it,
                so this now uses that exact link and opens in a new tab. */}
            <a
              href="https://wa.me/923332359864"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ibd-navy hover:underline"
            >
              Contact our support team
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
