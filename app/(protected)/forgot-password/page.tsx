"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { requestPasswordReset } from "@/app/actions/auth";
import { getRateLimitMessage, thrownFields } from "@/lib/errors";
import { inputCls } from "@/components/auth/authStyles";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormError } from "@/components/auth/FormError";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError("Enter a valid email");
      return;
    }
    setError("");
    setApiError("");
    setLoading(true);

    try {
      const result = await requestPasswordReset(email);

      if (!result.success) {
        // Spec 050 §2: show the wait from details.retryAfter on a 429.
        throw new Error(
          result.error?.code === "RATE_LIMIT_EXCEEDED"
            ? getRateLimitMessage(result.error.details)
            : result.message,
        );
      }

      setSent(true);
    } catch (err) {
      setApiError(thrownFields(err).message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Reset Password" subtitle="Enter your email and we'll send you a reset link">
      {sent ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-4"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
            className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto"
          >
            <svg
              className="w-8 h-8 text-green-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
              />
            </svg>
          </motion.div>
          <h2 className="font-body font-bold text-lg text-ibd-dark">Check your inbox</h2>
          <p className="font-body text-sm text-gray-500">
            We sent a password reset link to{" "}
            <span className="font-bold text-ibd-dark">{email}</span>. The link expires in 1 hour.
          </p>
          <p className="font-body text-xs text-gray-400">
            Didn&apos;t get it? Check your spam folder or{" "}
            <button
              onClick={() => setSent(false)}
              className="text-ibd-navy font-bold hover:underline"
            >
              try again
            </button>
            .
          </p>
          <Link
            href="/login"
            className="tap-link inline-block mt-2 font-body font-bold text-sm text-ibd-navy hover:underline"
          >
            Back to Sign In
          </Link>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormError message={apiError} />

          <div>
            <label
              htmlFor="page-email-address"
              className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="page-email-address"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputCls(error)}
            />
            {error && <p className="font-body text-xs text-red-500 mt-1">{error}</p>}
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full bg-ibd-navy text-white font-body font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <SpinnerIcon className="w-4 h-4 animate-spin" /> Sending…
              </>
            ) : (
              "Send Reset Link"
            )}
          </motion.button>

          <Link
            href="/login"
            className="tap-link flex items-center justify-center gap-1.5 font-body text-sm text-gray-500 hover:text-ibd-navy transition-colors"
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
            Back to Sign In
          </Link>
        </form>
      )}
    </AuthLayout>
  );
}

function SpinnerIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}
