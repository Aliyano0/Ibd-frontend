"use client";

import { safeCallbackPath } from "@/lib/safeRedirect";
import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useSession } from "next-auth/react";
import { loginUserAction, resendVerificationEmail } from "@/app/actions/auth-nextauth";
import { getRateLimitMessage, thrownFields } from "@/lib/errors";
import { toast } from "sonner";
import { inputCls } from "@/components/auth/authStyles";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormError } from "@/components/auth/FormError";
import { PasswordField } from "@/components/auth/PasswordField";
import { pushLeavingPixel } from "@/lib/metaPixel";

/**
 * Messages for the backend's Google sign-in redirects (`/login?error=…`). `oauth_state` (spec 059): the answer did
 * not belong to a sign-in started in this browser, so it was refused.
 */
const GOOGLE_SIGN_IN_ERRORS: Record<string, string> = {
  oauth_state: "We couldn't confirm your Google sign-in. Please try again.",
  oauth_denied: "Google sign-in was cancelled.",
};
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Spec 059: only a path on this site (an address-bar value went straight to router.push).
  const callbackUrl = safeCallbackPath(searchParams.get("callbackUrl"));
  const errorParam = searchParams.get("error");
  const { update } = useSession();

  const [form, setForm] = useState({ email: "", password: "", rememberMe: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState(GOOGLE_SIGN_IN_ERRORS[errorParam ?? ""] ?? "");
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [sessionExpired, setSessionExpired] = useState(errorParam === "SessionExpired");
  const [passwordChanged, setPasswordChanged] = useState(errorParam === "PasswordChanged");

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password.trim()) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setApiError("");
    setNeedsVerification(false);
    setResendMessage(null);
    setSessionExpired(false);
    setPasswordChanged(false);

    try {
      const result = await loginUserAction(form.email, form.password, form.rememberMe);

      if (!result.success) {
        // Check if error is about email verification
        if (result.error?.toLowerCase().includes("verify your email")) {
          setNeedsVerification(true);
        }
        // Spec 050 §2: rate-limited logins show the wait from details.retryAfter.
        throw new Error(
          result.retryAfter !== undefined
            ? getRateLimitMessage({ retryAfter: result.retryAfter })
            : result.error || "Login failed",
        );
      }

      // Force NextAuth to update session immediately
      await update();

      // Show success toast
      toast.success("Login successful! Redirecting...");

      // Redirect to callback URL or home page on success. Into /admin while the Meta Pixel runs, the page is
      // loaded fresh so the Pixel never runs on admin pages (spec 071 D1).
      if (pushLeavingPixel(router, callbackUrl) === "push") router.refresh();
    } catch (err) {
      setApiError(thrownFields(err).message ?? "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    if (!form.email.trim()) {
      setResendMessage({ type: "error", text: "Please enter your email address" });
      return;
    }

    setResendLoading(true);
    setResendMessage(null);

    try {
      const result = await resendVerificationEmail(form.email.trim());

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

  return (
    <AuthLayout title="Welcome Back" subtitle="Sign in to your IBD account">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Session expired message */}
        <AnimatePresence>
          {sessionExpired && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2.5 p-3.5 bg-blue-50 border border-blue-200 rounded-xl"
            >
              <svg
                className="w-4 h-4 text-blue-500 shrink-0"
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
              <div>
                <p className="font-body font-bold text-sm text-blue-900">Session Expired</p>
                <p className="font-body text-xs text-blue-700 mt-0.5">
                  Your session has expired. Please sign in again to continue.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Password changed — every device was signed out (spec 050 §1) */}
        <AnimatePresence>
          {passwordChanged && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2.5 p-3.5 bg-green-50 border border-green-200 rounded-xl"
            >
              <svg
                className="w-4 h-4 text-green-600 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
              <div>
                <p className="font-body font-bold text-sm text-green-900">Password changed</p>
                <p className="font-body text-xs text-green-700 mt-0.5">
                  For your security, every device was signed out. Please sign in again.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* API error */}
        <FormError message={apiError} />

        {/* Resend Verification Section */}
        <AnimatePresence>
          {needsVerification && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3"
            >
              <div className="flex items-start gap-2.5">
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
                    d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                  />
                </svg>
                <div className="flex-1">
                  <p className="font-body font-bold text-sm text-amber-900">
                    Email Verification Required
                  </p>
                  <p className="font-body text-xs text-amber-700 mt-1">
                    Please check your email and click the verification link to activate your
                    account.
                  </p>
                </div>
              </div>

              {resendMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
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
                type="button"
                onClick={handleResendEmail}
                disabled={resendLoading}
                className="w-full px-4 py-2 bg-amber-600 text-white font-body font-bold text-sm rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {resendLoading ? (
                  <>
                    <SpinnerIcon className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Resend Verification Email"
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Email */}
        <div>
          <label
            htmlFor="page-email"
            className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5"
          >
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

        {/* Password */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="page-password"
              className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="tap-link font-body text-xs text-ibd-navy hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordField
            id="page-password"
            value={form.password}
            onChange={(value) => setForm({ ...form, password: value })}
            autoComplete="current-password"
            error={errors.password}
            fade
          />
        </div>

        {/* Remember me */}
        <label className="relative flex min-h-11 items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={form.rememberMe}
            onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-ibd-navy/40 peer-focus-visible:ring-offset-2 ${
              form.rememberMe ? "bg-ibd-navy border-ibd-navy" : "border-gray-300"
            }`}
          >
            {form.rememberMe && (
              <svg
                className="w-2.5 h-2.5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            )}
          </span>
          <span className="font-body text-sm text-gray-600">Remember me for 30 days</span>
        </label>

        {/* Submit */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="w-full bg-ibd-navy text-white font-body font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <SpinnerIcon className="w-4 h-4 animate-spin" /> Signing in…
            </>
          ) : (
            "Sign In"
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
          href={`${process.env.NEXT_PUBLIC_API_URL}/auth/google/login?returnTo=${encodeURIComponent(callbackUrl)}`}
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
          Don&apos;t have an account?{" "}
          <Link href="/register" className="tap-link text-ibd-navy font-bold hover:underline">
            Create one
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthLayout title="Welcome Back" subtitle="Sign in to your IBD account">
          <div className="flex items-center justify-center py-12">
            <SpinnerIcon className="w-8 h-8 text-ibd-navy animate-spin" />
          </div>
        </AuthLayout>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
