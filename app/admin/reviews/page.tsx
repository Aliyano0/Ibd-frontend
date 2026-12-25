"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { getAdminReviews, setReviewStatus } from "@/app/actions/admin";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import ReviewLinksPanel from "@/components/admin/ReviewLinksPanel";
import { reviewSourceLabel } from "@/lib/reviewLinks";
import type { Review, ReviewStatus } from "@/types/api";

const TABS: Array<{ key: ReviewStatus; label: string }> = [
  { key: "PENDING", label: "Waiting" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

const dateInPakistan = (value: string): string =>
  new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default function AdminReviewsPage() {
  const [tab, setTab] = useState<ReviewStatus>("PENDING");
  // The links have their own list and form; the review lists stay as they were left (spec 074 §5)
  const [showLinks, setShowLinks] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [counts, setCounts] = useState<Record<ReviewStatus, number>>({
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [current, ...others] = await Promise.all([
        getAdminReviews({ status: tab, page, limit: 20 }),
        ...TABS.filter((t) => t.key !== tab).map((t) =>
          getAdminReviews({ status: t.key, page: 1, limit: 1 }),
        ),
      ]);
      if (!current.success || !current.data) {
        setError(current.message || "Could not load reviews");
        return;
      }
      setReviews(current.data.reviews);
      setTotalPages(current.data.pagination.totalPages);
      setCounts((prev) => ({ ...prev, [tab]: current.data!.pagination.total }));
      others.forEach((response, index) => {
        const otherTab = TABS.filter((t) => t.key !== tab)[index]!.key;
        if (response.success && response.data) {
          setCounts((prev) => ({ ...prev, [otherTab]: response.data!.pagination.total }));
        }
      });
    } catch {
      setError("Could not load reviews");
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching on tab/page change is the effect's job; state is set only in async callbacks
    void load();
  }, [load]);

  const decide = async (reviewId: string, status: "APPROVED" | "REJECTED") => {
    setBusy(reviewId);
    try {
      const response = await setReviewStatus(reviewId, status);
      if (response.success) {
        toast.success(status === "APPROVED" ? "Review approved" : "Review rejected");
        setConfirming(null);
        await load();
      } else {
        toast.error(response.message || "Could not update the review");
      }
    } catch {
      toast.error("Could not update the review");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ibd-dark sm:text-3xl">Reviews</h1>
          <p className="font-body text-sm text-gray-500">
            Approve new reviews before they appear on product pages.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Reviews and links">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={!showLinks && tab === item.key}
            onClick={() => {
              setShowLinks(false);
              setTab(item.key);
              setPage(1);
            }}
            className={`min-h-11 rounded-xl px-4 py-2 font-body text-sm font-bold transition-colors ${
              !showLinks && tab === item.key
                ? "bg-ibd-navy text-white"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {item.label} ({counts[item.key]})
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={showLinks}
          onClick={() => setShowLinks(true)}
          className={`min-h-11 rounded-xl px-4 py-2 font-body text-sm font-bold transition-colors ${
            showLinks
              ? "bg-ibd-navy text-white"
              : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
          }`}
        >
          Links
        </button>
      </div>

      {showLinks && <ReviewLinksPanel />}

      {!showLinks && error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="font-body text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-2 font-body text-sm font-bold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {showLinks ? null : loading ? (
        <AdminCardListSkeleton />
      ) : reviews.length === 0 ? (
        <p className="rounded-2xl border border-gray-100 bg-white p-8 text-center font-body text-sm text-gray-500">
          No {tab.toLowerCase()} reviews.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="min-w-0 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-sm font-bold text-ibd-dark">
                  {review.product?.name ?? review.productId}
                </span>
                <span
                  className="rounded-full bg-amber-50 px-2 py-0.5 font-body text-xs font-bold text-amber-700"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {"★".repeat(review.rating)}
                  <span className="text-gray-300">{"★".repeat(5 - review.rating)}</span>
                </span>
                {review.isVerifiedPurchase && (
                  <span className="rounded-full bg-green-50 px-2 py-0.5 font-body text-xs font-bold text-green-700">
                    Verified purchase
                  </span>
                )}
              </div>
              <p className="mt-2 font-body text-sm font-bold text-ibd-dark">
                {review.title || "(no title)"}
              </p>
              <p className="mt-1 break-words font-body text-sm text-gray-600">{review.comment}</p>
              <p className="mt-3 font-body text-xs text-gray-500">
                {review.displayName} · {dateInPakistan(review.createdAt)}
              </p>
              {reviewSourceLabel(review) && (
                <p className="mt-1 break-words font-body text-xs text-gray-500">
                  {reviewSourceLabel(review)}
                </p>
              )}

              {tab === "PENDING" && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={busy === review.id}
                    onClick={() => void decide(review.id, "APPROVED")}
                    className="min-h-11 flex-1 rounded-xl bg-green-600 px-4 py-2 font-body text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busy === review.id}
                    onClick={() => setConfirming(review.id)}
                    className="min-h-11 flex-1 rounded-xl border border-red-200 bg-white px-4 py-2 font-body text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
              {confirming === review.id && (
                <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                  <p className="font-body text-sm text-red-700">Reject this review?</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      className="min-h-9 flex-1 rounded-lg border border-gray-300 bg-white px-3 font-body text-xs font-bold text-gray-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy === review.id}
                      onClick={() => void decide(review.id, "REJECTED")}
                      className="min-h-9 flex-1 rounded-lg bg-red-600 px-3 font-body text-xs font-bold text-white disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {!showLinks && totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-11 rounded-xl border border-gray-200 bg-white px-4 font-body text-sm font-bold disabled:opacity-50"
          >
            Previous
          </button>
          <span className="font-body text-sm text-gray-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="min-h-11 rounded-xl border border-gray-200 bg-white px-4 font-body text-sm font-bold disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
