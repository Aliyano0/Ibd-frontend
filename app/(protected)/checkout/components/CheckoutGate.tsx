/**
 * Checkout Gate Component
 *
 * Presents login/guest fork for unauthenticated users at checkout entry.
 * Feature-flagged via NEXT_PUBLIC_ENABLE_CHECKOUT_GATE environment variable.
 */

"use client";

import { useState } from "react";
import { formatRs } from "@/lib/shipping";
import { signIn } from "next-auth/react";
import { motion } from "motion/react";
import { useCartStore } from "@/store/useCartStore";
import { usePricedCartSubtotal } from "@/hooks/usePricedCartSubtotal";
import { sendDraftLink } from "@/app/actions/draftOrders";

interface CheckoutGateProps {
  onGuestSelected: () => void;
}

export function CheckoutGate({ onGuestSelected }: CheckoutGateProps) {
  const { items, kits } = useCartStore();
  const lineCount = items.length + kits.length;
  const goodsSubtotal = usePricedCartSubtotal();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // "Email me my saved checkout" (Spec 040 §7) — lets a returning guest pull up a
  // saved checkout without waiting for the automatic reminder. The response is
  // deliberately generic, so it is shown as-is whether or not a draft was found.
  const [linkEmail, setLinkEmail] = useState("");
  const [linkSending, setLinkSending] = useState(false);
  const [linkMessage, setLinkMessage] = useState("");

  const handleLogin = async () => {
    setIsLoggingIn(true);

    // Track analytics
    if (typeof window !== "undefined" && window.gtag) {
      window.gtag("event", "checkout_path_selected", {
        event_category: "Checkout",
        event_label: "login",
        value: 1,
      });
    }

    await signIn(undefined, {
      callbackUrl: "/checkout",
    });
  };

  const handleGuestClick = () => {
    // Track analytics
    if (typeof window !== "undefined" && window.gtag) {
      window.gtag("event", "checkout_path_selected", {
        event_category: "Checkout",
        event_label: "guest",
        value: 0,
      });
    }

    onGuestSelected();
  };

  const handleSendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (linkSending) return;

    const email = linkEmail.trim();
    if (!email) return;

    setLinkSending(true);
    setLinkMessage("");

    try {
      const response = await sendDraftLink(email);
      setLinkMessage(
        response.message ||
          "If a saved checkout exists for that address, we've emailed you a link.",
      );
    } catch {
      setLinkMessage("If a saved checkout exists for that address, we've emailed you a link.");
    } finally {
      setLinkSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-4xl w-full"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-body font-bold text-3xl md:text-4xl text-ibd-dark mb-2">Checkout</h1>
          <p className="font-body text-sm text-gray-600">
            {lineCount} {lineCount === 1 ? "item" : "items"} • {formatRs(goodsSubtotal)}
          </p>
        </div>

        {/* Fork Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {/* Login Path */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-2xl border-2 border-ibd-navy shadow-lg p-6 cursor-pointer"
            onClick={handleLogin}
          >
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-ibd-navy/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg
                  className="w-8 h-8 text-ibd-navy"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
              <h2 className="font-body font-bold text-xl text-ibd-dark mb-1">Have an Account?</h2>
              <p className="font-body text-xs text-gray-600">Login for a faster checkout</p>
            </div>

            <ul className="space-y-2 mb-6">
              <li className="flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-green-600 shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="font-body text-sm text-gray-700">Use saved addresses</span>
              </li>
              <li className="flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-green-600 shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="font-body text-sm text-gray-700">Track order history</span>
              </li>
              <li className="flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-green-600 shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="font-body text-sm text-gray-700">Faster future checkouts</span>
              </li>
            </ul>

            <button
              disabled={isLoggingIn}
              className="w-full bg-ibd-navy text-white font-body font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoggingIn ? "Redirecting..." : "Login to Checkout"}
            </button>
          </motion.div>

          {/* Guest Path */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-2xl border-2 border-gray-200 shadow-lg p-6 cursor-pointer hover:border-gray-300 transition-colors"
            onClick={handleGuestClick}
          >
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg
                  className="w-8 h-8 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <h2 className="font-body font-bold text-xl text-ibd-dark mb-1">New Customer?</h2>
              <p className="font-body text-xs text-gray-600">Checkout without an account</p>
            </div>

            <ul className="space-y-2 mb-6">
              <li className="flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-green-600 shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="font-body text-sm text-gray-700">Quick checkout</span>
              </li>
              <li className="flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-green-600 shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="font-body text-sm text-gray-700">No signup required</span>
              </li>
              <li className="flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-green-600 shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="font-body text-sm text-gray-700">Create account later</span>
              </li>
            </ul>

            <button className="w-full bg-gray-100 text-ibd-dark font-body font-bold text-sm py-3 rounded-xl hover:bg-gray-200 transition-colors">
              Continue as Guest
            </button>
          </motion.div>
        </div>

        {/* Saved checkout — "email me my link" (Spec 040 §7) */}
        <div className="mt-8 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="font-body font-bold text-sm text-ibd-dark">Saved a checkout earlier?</p>
          <p className="font-body text-xs text-gray-500 mt-1 mb-3">
            Enter the email you used and we&apos;ll send you a link to pick up where you left off.
          </p>

          <form onSubmit={handleSendLink} className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              value={linkEmail}
              onChange={(e) => setLinkEmail(e.target.value)}
              placeholder="you@example.com"
              required
              disabled={linkSending}
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={linkSending || linkEmail.trim().length === 0}
              className="px-5 py-2.5 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {linkSending ? "Sending…" : "Email Me My Link"}
            </button>
          </form>

          {linkMessage && <p className="font-body text-xs text-gray-600 mt-3">{linkMessage}</p>}
        </div>

        {/* Security Badge */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
            <svg
              className="w-4 h-4 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
            <span className="font-body text-xs text-green-800">
              Secure checkout • SSL encrypted
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
