/**
 * Draft resume banners (Spec 039 — Feature 8)
 *
 * Four states:
 *  - A checkout saved on an account, opened signed out → "Sign in to finish your checkout", or continue as a guest
 *    (spec 055 §21).
 *  - The same, opened while signed in to a different account → sign out, or go to one's own checkout (§21).
 *  - Expired / invalid resume link (404/410) → "This checkout link has expired"
 *    banner with a "Start Fresh Checkout" button that clears the resume param.
 *  - Successful resume with a change report → dismissible banner listing price
 *    updates, auto-removed out-of-stock items, promo and shipping changes.
 */

"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import type { ResumeNotice } from "../hooks/useDraftOrder";

interface ResumeExpiredBannerProps {
  message: string;
  /**
   * Heading — defaults to the expired-link copy. The "nothing left to restore"
   * case (every item out of stock) reuses the same panel with a different title.
   */
  title?: string;
  /** Button label — defaults to "Start Fresh Checkout" */
  actionLabel?: string;
  onStartFresh: () => void;
}

export function ResumeExpiredBanner({
  message,
  title = "This checkout link has expired",
  actionLabel = "Start Fresh Checkout",
  onStartFresh,
}: ResumeExpiredBannerProps) {
  return (
    <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl sm:rounded-2xl p-4 sm:p-5">
      <div className="flex items-start gap-3">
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
            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
          />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="font-body font-bold text-sm text-amber-900 mb-1">{title}</p>
          <p className="font-body text-xs text-amber-800 mb-3">{message}</p>
          <button
            type="button"
            onClick={onStartFresh}
            className="px-4 py-2 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const NOTICE_STYLES: Record<ResumeNotice["kind"], { label: string; classes: string }> = {
  price: { label: "Price updated", classes: "text-blue-800" },
  stock: { label: "Stock changed", classes: "text-amber-800" },
  unavailable: { label: "Item removed", classes: "text-red-800" },
  promo: { label: "Promo code", classes: "text-amber-800" },
  shipping: { label: "Shipping", classes: "text-amber-800" },
  cart: { label: "Your cart", classes: "text-amber-800" },
};

interface ResumeChangesBannerProps {
  notices: ResumeNotice[];
  onDismiss: () => void;
}

export function ResumeChangesBanner({ notices, onDismiss }: ResumeChangesBannerProps) {
  return (
    <AnimatePresence>
      {notices.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="mb-5 bg-blue-50 border border-blue-200 rounded-xl sm:rounded-2xl p-4 sm:p-5"
        >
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
            <div className="min-w-0 flex-1">
              <p className="font-body font-bold text-sm text-blue-900 mb-2">
                Your saved checkout was restored with a few updates
              </p>
              <ul className="space-y-1">
                {notices.map((notice) => (
                  <li
                    key={notice.message}
                    className={`font-body text-xs ${NOTICE_STYLES[notice.kind].classes}`}
                  >
                    <span className="font-bold">{NOTICE_STYLES[notice.kind].label}:</span>{" "}
                    {notice.message}
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss"
              className="p-1 text-blue-400 hover:text-blue-600 rounded-lg transition-all shrink-0"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const resumePath = (resumeToken: string) => `/checkout?resume=${encodeURIComponent(resumeToken)}`;

const PRIMARY =
  "mt-6 flex min-h-11 w-full items-center justify-center rounded-xl bg-ibd-navy px-5 py-2.5 font-body text-sm font-bold text-white hover:bg-ibd-dark disabled:opacity-50";
const QUIET_LINK =
  "mt-2 inline-flex min-h-11 items-center px-3 font-body text-sm text-gray-600 underline hover:text-ibd-dark";

/** A whole screen in place of the checkout, while an account's saved checkout cannot be shown */
function HeldCheckout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm sm:p-8">
        <h1 className="font-body font-bold text-2xl text-ibd-dark">{title}</h1>
        {children}
      </div>
    </div>
  );
}

interface ResumeSignInProps {
  resumeToken: string;
  onContinueAsGuest: () => void;
  pending: boolean;
  error: string | null;
}

/** A signed-out shopper who opens an account's saved checkout */
export function ResumeSignIn({
  resumeToken,
  onContinueAsGuest,
  pending,
  error,
}: ResumeSignInProps) {
  return (
    <HeldCheckout title="Sign in to finish your checkout">
      <p className="mt-3 font-body text-sm text-gray-600">
        This checkout is saved to your account. Sign in and you will come straight back to it.
      </p>
      <Link
        href={`/login?callbackUrl=${encodeURIComponent(resumePath(resumeToken))}`}
        className={PRIMARY}
      >
        Sign in to continue
      </Link>
      <button
        type="button"
        onClick={onContinueAsGuest}
        disabled={pending}
        className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-ibd-navy px-5 py-2.5 font-body text-sm font-bold text-ibd-navy hover:bg-gray-50 disabled:opacity-50"
      >
        {pending ? "Opening your checkout…" : "Continue as guest"}
      </button>
      <p className="mt-2 font-body text-xs text-gray-500">
        Can’t sign in? As a guest, this checkout leaves your account and the order won’t show there.
      </p>
      {error && (
        <p role="alert" className="mt-3 font-body text-sm text-red-700">
          {error}
        </p>
      )}
      <Link href="/" className={QUIET_LINK}>
        Back to the shop
      </Link>
    </HeldCheckout>
  );
}

interface ResumeOtherAccountProps {
  resumeToken: string;
  signedInAs: string | null | undefined;
}

/** A shopper signed in to a different account than the one the checkout was saved on */
export function ResumeOtherAccount({ resumeToken, signedInAs }: ResumeOtherAccountProps) {
  const signOutAndReturn = () => {
    // This device's cart belongs to the account signing out (which keeps its own copy): left here, signing in to
    // the other account would add these items to it
    const { items, kits, promoCode, clearCart } = useCartStore.getState();
    clearCart();
    signOut({ callbackUrl: resumePath(resumeToken) }).catch(() => {
      useCartStore.setState({ items, kits, promoCode }); // still signed in: the cart stays
      toast.error("We could not sign you out. Check your connection and try again.");
    });
  };

  return (
    <HeldCheckout title="This checkout belongs to another account">
      <p className="mt-3 font-body text-sm text-gray-600">
        You are signed in{signedInAs ? " as " : ""}
        {signedInAs && <strong className="break-words">{signedInAs}</strong>}. Sign out to open this
        checkout: you can then sign in to its account or continue as a guest.
      </p>
      <button type="button" onClick={signOutAndReturn} className={PRIMARY}>
        Sign out and continue
      </button>
      <Link href="/checkout" className={QUIET_LINK}>
        Go to my own checkout
      </Link>
    </HeldCheckout>
  );
}
