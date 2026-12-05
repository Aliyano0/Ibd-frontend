"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";

/**
 * Shown in place of a page that threw while drawing, with the shop's header and footer still around it. Without it
 * the whole document falls to global-error's bare "Application error".
 */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-ibd-cream px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm sm:p-8">
        <h1 className="font-heading text-2xl text-ibd-dark">Something went wrong</h1>
        <p className="mt-3 font-body text-sm text-gray-600">
          This page could not be shown. Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 flex min-h-11 w-full items-center justify-center rounded-xl bg-ibd-navy px-5 py-2.5 font-body text-sm font-bold text-white hover:bg-ibd-dark"
        >
          Try again
        </button>
        <Link
          href="/"
          className="mt-2 inline-flex min-h-11 items-center px-3 font-body text-sm text-gray-600 underline hover:text-ibd-dark"
        >
          Back to the shop
        </Link>
      </div>
    </div>
  );
}
