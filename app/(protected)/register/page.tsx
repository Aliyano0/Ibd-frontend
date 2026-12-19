"use client";

import { thrownFields } from "@/lib/errors";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { registerUser, resendVerificationEmail } from "@/app/actions/auth";
import { toast } from "sonner";
import { inputCls, labelCls } from "@/components/auth/authStyles";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormError } from "@/components/auth/FormError";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { meetsAllPasswordRules } from "@/lib/passwordRules";
import { trackPixel } from "@/lib/metaPixel";

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
    if (!form.phone.trim()) e.phone = "Phone number is required";
    if (!form.password) e.password = "Password is required";
    else if (!meetsAllPasswordRules(form.password))
      e.password = "Password does not meet all requirements";
    if (form.password !== form.confirm) e.confirm = "Passwords do not match";
    if (!acceptedTerms) e.terms = "You must accept the terms and conditions";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setApiError("");

    try {
      const result = await registerUser({
        fullName: form.fullName,
        email: form.email,
        phoneNumber: form.phone,
        password: form.password,
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      trackPixel("CompleteRegistration", { status: true });
      setSubmitted(true);
    } catch (err) {
      setApiError(thrownFields(err).message ?? "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setResendLoading(true);
    setResendMessage(null);

    try {
      const result = await resendVerificationEmail(form.email);

      if (result.success) {
        setResendMessage({
          type: "success",
          text: "Verification email sent! Please check your inbox.",
        });
        toast.success("Verification email sent successfully!");
      } else {
        setResendMessage({ type: "error", text: result.message || "Failed to send email" });
      }
    } catch {
      setResendMessage({ type: "error", text: "An error occurred. Please try again." });
    } finally {
      setResendLoading(false);
    }
  };

  // FR-AUTH-004: Success — show "check your email" screen
  if (submitted) {
    return (
      <AuthLayout title="Check Your Email" subtitle="">
        <div className="text-center space-y-4">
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
          <h2 className="font-body font-bold text-lg text-ibd-dark">Verification email sent!</h2>
          <p className="font-body text-sm text-gray-500">
            We&apos;ve sent a verification link to{" "}
            <span className="font-bold text-ibd-dark">{form.email}</span>. Please check your inbox
            and click the link to activate your account.
          </p>
          <p className="font-body text-xs text-gray-400">The link expires in 24 hours.</p>

          {/* Resend Email Section */}
          <div className="pt-4 space-y-3">
            <p className="font-body text-xs text-gray-500">Didn&apos;t receive the email?</p>

            {resendMessage && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`text-sm font-body p-3 rounded-lg ${
                  resendMessage.type === "success"
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {resendMessage.text}
              </motion.div>
            )}

            <button
              onClick={handleResendEmail}
              disabled={resendLoading}
              className="inline-block px-6 py-2 border-2 border-ibd-navy text-ibd-navy font-body font-bold text-sm rounded-xl hover:bg-ibd-navy hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {resendLoading ? "Sending..." : "Resend Verification Email"}
            </button>
          </div>

          <Link
            href="/login"
            className="inline-block mt-2 font-body font-bold text-sm text-gray-500 hover:text-ibd-navy hover:underline"
          >
            Back to Sign In
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create Account" subtitle="Join IBD and start shopping">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* API error */}
        <FormError message={apiError} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Full name */}
          <div className="sm:col-span-2">
            <label htmlFor="page-full-name" className={labelCls}>
              Full Name
            </label>
            <input
              id="page-full-name"
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Ayesha Khan"
              autoComplete="name"
              className={inputCls(errors.fullName)}
            />
            {errors.fullName && (
              <p className="font-body text-xs text-red-500 mt-1">{errors.fullName}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="page-email" className={labelCls}>
              Email
            </label>
            <input
              id="page-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputCls(errors.email)}
            />
            {errors.email && <p className="font-body text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>

          {/* Phone */}
          <div>
            <label htmlFor="page-phone" className={labelCls}>
              Phone
            </label>
            <input
              id="page-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+92 300 000 0000"
              autoComplete="tel"
              className={inputCls(errors.phone)}
            />
            {errors.phone && <p className="font-body text-xs text-red-500 mt-1">{errors.phone}</p>}
          </div>
        </div>

        {/* Password */}
        <div>
          <label htmlFor="page-password" className={labelCls}>
            Password
          </label>
          <PasswordField
            id="page-password"
            value={form.password}
            onChange={(value) => setForm({ ...form, password: value })}
            autoComplete="new-password"
            error={errors.password}
          />

          <PasswordStrength password={form.password} />
        </div>

        {/* Confirm password */}
        <div>
          <label htmlFor="page-confirm-password" className={labelCls}>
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

        {/* Terms and Conditions Checkbox */}
        <div className="space-y-2">
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative flex items-center justify-center mt-0.5">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="w-4 h-4 border-2 border-gray-300 rounded text-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 cursor-pointer"
              />
            </div>
            <span className="font-body text-sm text-gray-700 leading-snug">
              I agree to the{" "}
              <Link
                href="/terms-and-conditions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ibd-navy font-bold hover:underline"
              >
                Terms and Conditions
              </Link>
            </span>
          </label>
          {errors.terms && <p className="font-body text-xs text-red-500 ml-7">{errors.terms}</p>}
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="w-full bg-ibd-navy text-white font-body font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <SpinnerIcon className="w-4 h-4 animate-spin" /> Creating account…
            </>
          ) : (
            "Create Account"
          )}
        </motion.button>

        {/* Divider */}
        <div className="relative flex items-center justify-center my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative bg-white px-4">
            <span className="font-body text-xs text-gray-400 uppercase tracking-wider">
              Or continue with
            </span>
          </div>
        </div>

        {/* Google Sign In */}
        <motion.a
          whileTap={{ scale: 0.98 }}
          href={`${process.env.NEXT_PUBLIC_API_URL}/auth/google/login?returnTo=/`}
          className="w-full bg-white border-2 border-gray-200 text-gray-700 font-body font-bold text-sm py-3 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-colors flex items-center justify-center gap-3 group"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Sign in with Google</span>
        </motion.a>

        <p className="text-center font-body text-sm text-gray-500">
          Already have an account?{" "}
          <Link href="/login" className="tap-link text-ibd-navy font-bold hover:underline">
            Sign in
          </Link>
        </p>

        <p className="text-center font-body text-sm text-gray-500 mt-2">
          Just browsing?{" "}
          <Link href="/cart" className="tap-link text-ibd-navy font-bold hover:underline">
            Continue as Guest →
          </Link>
        </p>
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
