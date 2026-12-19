"use client";

import { safeCallbackPath } from "@/lib/safeRedirect";
import { useEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { completeGoogleOAuth } from "@/app/actions/google-auth";
import { signIn } from "next-auth/react";
import { pushLeavingPixel } from "@/lib/metaPixel";

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { update } = useSession();
  const [error, setError] = useState<string | null>(null);
  // Spec 064: the one-time code can be traded once. `update` changes identity when the session finishes loading, which
  // used to re-run this effect and made the page ask twice; the second ask would now be refused.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const handleGoogleCallback = async () => {
      try {
        const code = searchParams.get("code");
        const returnToParam = searchParams.get("returnTo");

        // Take the code out of the address bar at once: no history entry or Referer keeps it.
        const cleaned = new URL(window.location.href);
        cleaned.searchParams.delete("code");
        window.history.replaceState(window.history.state, "", cleaned.pathname + cleaned.search);

        const result = await completeGoogleOAuth(code);

        if (!result.success) {
          setError(result.error || "Authentication failed.");
          return;
        }

        // Sign in to NextAuth using a special Google provider
        // We'll pass the tokens and user data
        const signInResult = await signIn("google-oauth", {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          userJson: JSON.stringify(result.user),
          redirect: false,
        });

        if (signInResult?.error) {
          setError("Failed to create session. Please try again.");
          return;
        }

        // Force NextAuth to update session immediately
        await update();

        // Redirect to the intended destination (a fresh page load into /admin while the Meta Pixel runs, spec 071 D1)
        if (
          pushLeavingPixel(router, safeCallbackPath(result.returnTo ?? returnToParam)) === "push"
        ) {
          router.refresh();
        }
      } catch (err) {
        console.error("Google OAuth callback error:", err);
        setError("An error occurred. Please try again.");
      }
    };

    handleGoogleCallback();
  }, [router, searchParams, update]);

  if (error) {
    return (
      <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-500"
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
          </div>
          <h2 className="font-body font-bold text-lg text-ibd-dark mb-2">Authentication Error</h2>
          <p className="font-body text-sm text-gray-600 mb-6">{error}</p>
          {/* A full page load on purpose, and `/login` is a real page (route group): the lint rule only sees it as
              matching the campaign route `/[campaignSlug]` (spec 054 FE 3). */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/login"
            className="inline-block bg-ibd-navy text-white font-body font-bold text-sm px-6 py-3 rounded-xl hover:bg-ibd-dark transition-colors"
          >
            Back to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
          <svg
            className="w-8 h-8 text-blue-500 animate-spin"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
        </div>
        <h2 className="font-body font-bold text-lg text-ibd-dark mb-2">Completing Sign In</h2>
        <p className="font-body text-sm text-gray-600">
          Please wait while we set up your session...
        </p>
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <svg
                className="w-8 h-8 text-blue-500 animate-spin"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <h2 className="font-body font-bold text-lg text-ibd-dark mb-2">Loading...</h2>
          </div>
        </div>
      }
    >
      <GoogleCallbackContent />
    </Suspense>
  );
}
