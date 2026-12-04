"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { verifyEmail, resendVerificationEmail } from "@/app/actions/auth";
import { getRateLimitMessage } from "@/lib/errors";

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ibd-cream" />}>
      <VerifyEmailClient />
    </Suspense>
  );
}

type Status = "verifying" | "success" | "error" | "already-verified";

function VerifyEmailClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [verification, setStatus] = useState<Status>("verifying");
  // A link without a token has nothing to verify
  const status: Status = token ? verification : "error";
  const [email, setEmail] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!token) return;

    const verify = async () => {
      try {
        const result = await verifyEmail(token);

        if (!result.success) {
          // Spec 050 §2: a rate-limited verification shows the wait window.
          if (result.error?.code === "RATE_LIMIT_EXCEEDED") {
            setVerifyError(getRateLimitMessage(result.error.details));
          }
          throw new Error(result.message);
        }

        setStatus("success");
      } catch {
        setStatus("error");
      }
    };

    verify();
  }, [token]);

  const handleResendEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setResendMessage({ type: "error", text: "Please enter your email address" });
      return;
    }

    setResendLoading(true);
    setResendMessage(null);

    try {
      const result = await resendVerificationEmail(email.trim());

      if (result.success) {
        setResendMessage({
          type: "success",
          text: "Verification email sent! Please check your inbox.",
        });
        setEmail("");
      } else {
        setResendMessage({
          type: "error",
          text:
            result.error?.code === "RATE_LIMIT_EXCEEDED"
              ? getRateLimitMessage(result.error.details)
              : result.message || "Failed to send email",
        });
      }
    } catch {
      setResendMessage({ type: "error", text: "An error occurred. Please try again." });
    } finally {
      setResendLoading(false);
    }
  };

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
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
          {status === "verifying" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="w-16 h-16 bg-ibd-cream rounded-full flex items-center justify-center mx-auto">
                <svg
                  className="w-8 h-8 text-ibd-navy animate-spin"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
              </div>
              <h1 className="font-body font-bold text-lg text-ibd-dark">Verifying your email…</h1>
              <p className="font-body text-sm text-gray-500">Please wait a moment.</p>
            </motion.div>
          )}

          {status === "success" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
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
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </motion.div>
              <h1 className="font-body font-bold text-xl text-ibd-dark">Email Verified!</h1>
              <p className="font-body text-sm text-gray-500">
                Your account is now active. You can sign in and start shopping.
              </p>
              <Link
                href="/login"
                className="inline-block mt-2 bg-ibd-navy text-white font-body font-bold text-sm px-8 py-3 rounded-xl hover:bg-ibd-dark transition-colors"
              >
                Sign In to Your Account
              </Link>
            </motion.div>
          )}

          {status === "error" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto">
                <svg
                  className="w-8 h-8 text-red-400"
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
              <h1 className="font-body font-bold text-xl text-ibd-dark">Verification Failed</h1>
              <p className="font-body text-sm text-gray-500">
                {verifyError ??
                  "This verification link is invalid or has expired. Enter your email below to receive a new verification link."}
              </p>

              {/* Resend Verification Form */}
              <form onSubmit={handleResendEmail} className="space-y-3 mt-4">
                <div className="text-left">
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
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
                  />
                </div>

                {resendMessage && (
                  <div
                    className={`text-sm font-body p-3 rounded-lg ${
                      resendMessage.type === "success"
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {resendMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={resendLoading}
                  className="w-full bg-ibd-navy text-white font-body font-bold text-sm px-8 py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resendLoading ? "Sending..." : "Resend Verification Email"}
                </button>
              </form>

              <div className="flex flex-col gap-2 items-center mt-4">
                <Link
                  href="/register"
                  className="tap-link font-body text-sm text-ibd-navy hover:underline"
                >
                  Register a New Account
                </Link>
                <Link
                  href="/login"
                  className="tap-link font-body text-sm text-gray-500 hover:underline"
                >
                  Back to Sign In
                </Link>
              </div>
            </motion.div>
          )}

          {status === "already-verified" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto">
                <svg
                  className="w-8 h-8 text-blue-400"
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
              </div>
              <h1 className="font-body font-bold text-xl text-ibd-dark">Already Verified</h1>
              <p className="font-body text-sm text-gray-500">
                Your email has already been verified. You can sign in.
              </p>
              <Link
                href="/login"
                className="inline-block bg-ibd-navy text-white font-body font-bold text-sm px-8 py-3 rounded-xl hover:bg-ibd-dark transition-colors"
              >
                Sign In
              </Link>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
