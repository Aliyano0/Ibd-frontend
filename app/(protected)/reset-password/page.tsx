"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { resetPassword } from "@/app/actions/auth";
import { getRateLimitMessage, thrownFields } from "@/lib/errors";

const inputCls = (err?: string) =>
  `w-full px-4 py-3 border rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all bg-white ${
    err
      ? "border-red-300 focus:ring-red-200"
      : "border-gray-200 focus:ring-ibd-navy/20 focus:border-ibd-navy"
  }`;

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "One number", test: (p: string) => /\d/.test(p) },
  { label: "One special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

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
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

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
    else if (!PASSWORD_RULES.every((r) => r.test(form.password)))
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
      setTimeout(() => router.push("/login"), 3000);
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

  const passStrength = PASSWORD_RULES.filter((r) => r.test(form.password)).length;

  return (
    <AuthLayout title="Set New Password" subtitle="Choose a strong password for your account">
      <form onSubmit={handleSubmit} className="space-y-4">
        {apiError && (
          <div className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl">
            <svg
              className="w-4 h-4 text-red-500 shrink-0"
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
            <p className="font-body text-sm text-red-700">{apiError}</p>
          </div>
        )}

        {/* New password */}
        <div>
          <label
            htmlFor="page-new-password"
            className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
          >
            New Password
          </label>
          <div className="relative">
            <input
              id="page-new-password"
              type={showPass ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              autoComplete="new-password"
              className={`${inputCls(errors.password)} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              aria-label={showPass ? "Hide password" : "Show password"}
              aria-pressed={showPass}
              className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-600"
            >
              <EyeIcon open={showPass} />
            </button>
          </div>
          {errors.password && (
            <p className="font-body text-xs text-red-500 mt-1">{errors.password}</p>
          )}

          {form.password && (
            <div className="mt-2 space-y-1.5">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className={`flex-1 h-1 rounded-full transition-all duration-300 ${
                      i <= passStrength
                        ? passStrength <= 2
                          ? "bg-red-400"
                          : passStrength <= 3
                            ? "bg-amber-400"
                            : "bg-green-400"
                        : "bg-gray-100"
                    }`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                {PASSWORD_RULES.map((rule) => (
                  <div key={rule.label} className="flex items-center gap-1.5">
                    <svg
                      className={`w-3 h-3 shrink-0 ${rule.test(form.password) ? "text-green-500" : "text-gray-300"}`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span
                      className={`font-body text-xs ${rule.test(form.password) ? "text-gray-600" : "text-gray-400"}`}
                    >
                      {rule.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Confirm */}
        <div>
          <label
            htmlFor="page-confirm-password"
            className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
          >
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="page-confirm-password"
              type={showConfirm ? "text" : "password"}
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              placeholder="••••••••"
              autoComplete="new-password"
              className={`${inputCls(errors.confirm)} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((p) => !p)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              aria-pressed={showConfirm}
              className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-600"
            >
              <EyeIcon open={showConfirm} />
            </button>
          </div>
          {errors.confirm && (
            <p className="font-body text-xs text-red-500 mt-1">{errors.confirm}</p>
          )}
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

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
      />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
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

function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link
            href="/"
            className="font-heading text-ibd-dark text-4xl tracking-widest inline-block"
          >
            IBD
          </Link>
          <h1 className="font-body font-bold text-xl text-ibd-dark mt-2">{title}</h1>
          {subtitle && <p className="font-body text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">{children}</div>
      </motion.div>
    </div>
  );
}
