"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { resetPassword } from "@/app/actions/auth";
import { getRateLimitMessage, thrownFields } from "@/lib/errors";
import { pushLeavingPixel } from "@/lib/metaPixel";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormError } from "@/components/auth/FormError";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { meetsAllPasswordRules } from "@/lib/passwordRules";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ibd-cream" />}>
      <ResetPasswordClient />
    </Suspense>
  );
}

function ResetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  // Invalid / missing token
  if (!token) {
    return (
      <AuthLayout title="Invalid Link" subtitle="">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto">
            <svg
              className="w-7 h-7 text-red-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
          </div>
          <p className="font-body text-sm text-gray-500">
            This reset link is invalid or has expired. Please request a new one.
          </p>
          <Link href="/forgot-password" className="inline-block btn-primary">
            Request New Link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.password) e.password = "Password is required";
    else if (!meetsAllPasswordRules(form.password))
      e.password = "Password does not meet all requirements";
    if (form.password !== form.confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setApiError("");

    try {
      const result = await resetPassword(token, form.password);

      if (!result.success) {
        // Spec 050 §2: show the wait from details.retryAfter on a 429.
        throw new Error(
          result.error?.code === "RATE_LIMIT_EXCEEDED"
            ? getRateLimitMessage(result.error.details)
            : result.message,
        );
      }

      setDone(true);
      setTimeout(() => pushLeavingPixel(router, "/login"), 3000);
    } catch (err) {
      setApiError(thrownFields(err).message || "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthLayout title="Password Updated" subtitle="">
        <div className="text-center space-y-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto"
          >
            <svg
              className="w-8 h-8 text-green-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </motion.div>
          <h2 className="font-body font-bold text-lg text-ibd-dark">
            Password reset successfully!
          </h2>
          <p className="font-body text-sm text-gray-500">
            You&apos;ll be redirected to the sign in page in a moment.
          </p>
          <Link
            href="/login"
            className="inline-block font-body font-bold text-sm text-ibd-navy hover:underline"
          >
            Sign In Now
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Set New Password" subtitle="Choose a strong password for your account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError message={apiError} animated={false} />

        {/* New password */}
        <div>
          <label
            htmlFor="page-new-password"
            className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
          >
            New Password
          </label>
          <PasswordField
            id="page-new-password"
            value={form.password}
            onChange={(value) => setForm({ ...form, password: value })}
            autoComplete="new-password"
            error={errors.password}
          />

          <PasswordStrength password={form.password} />
        </div>

        {/* Confirm */}
        <div>
          <label
            htmlFor="page-confirm-password"
            className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
          >
            Confirm Password
          </label>
          <PasswordField
            id="page-confirm-password"
            value={form.confirm}
            onChange={(value) => setForm({ ...form, confirm: value })}
            autoComplete="new-password"
            error={errors.confirm}
            toggleName="confirm password"
          />
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="w-full bg-ibd-navy text-white font-body font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <SpinnerIcon className="w-4 h-4 animate-spin" /> Updating…
            </>
          ) : (
            "Update Password"
          )}
        </motion.button>
      </form>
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
