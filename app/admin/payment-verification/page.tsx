"use client";

/**
 * Admin Payment Verification Dashboard (Spec 039 — Feature 7)
 *
 * Pending list: filters (All/Today/Week/Month), sort (Newest/Oldest/Amount),
 * pagination, order cards with View Receipt / Approve / Reject.
 * Receipt viewer modal with keyboard shortcuts (A/R/Esc, desktop only).
 * Approve → confirm dialog; Reject → reason modal (quick-selects + custom).
 * History tab: all verified payments with approved/rejected filters.
 * Signed receipt URLs are regenerated on every fetch — never cached client-side.
 */

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { formatRs } from "@/lib/shipping";
import { useCallback, useEffect, useRef, useState } from "react";
import { humanOrderNumber } from "@/lib/orderNumber";
import { toast } from "sonner";
import {
  getPendingVerifications,
  verifyOrderPayment,
  getVerificationHistory,
} from "@/app/actions/adminPayment";
import type {
  PaginationMeta,
  PendingVerificationOrder,
  VerificationHistoryEntry,
} from "@/types/api";
import { ReceiptViewerModal } from "./ReceiptViewerModal";

const TIME_RANGES = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
] as const;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "amount", label: "Amount" },
] as const;

const ACCOUNT_LABELS: Record<string, string> = {
  bank: "Bank Account",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
  nayapay: "Nayapay",
};

/** Human "time ago" for order cards */
const timeAgo = (date: string): string => {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

export default function PaymentVerificationPage() {
  const [tab, setTab] = useState<"pending" | "history">("pending");

  // ── Pending list state ──
  const [orders, setOrders] = useState<PendingVerificationOrder[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeRange, setTimeRange] = useState<(typeof TIME_RANGES)[number]["value"]>("all");
  const [sortBy, setSortBy] = useState<(typeof SORT_OPTIONS)[number]["value"]>("newest");
  const [page, setPage] = useState(1);

  // ── Receipt viewer / actions ──
  const [viewing, setViewing] = useState<PendingVerificationOrder | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // ── History state ──
  const [history, setHistory] = useState<VerificationHistoryEntry[]>([]);
  const [historyPagination, setHistoryPagination] = useState<PaginationMeta | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyStatus, setHistoryStatus] = useState<"all" | "approved" | "rejected">("all");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyError, setHistoryError] = useState("");
  /** Which filters the list on screen was loaded with */
  const pendingShown = useRef("");
  const historyShown = useRef("");

  const fetchPending = useCallback(async () => {
    setLoading(true);
    setError("");
    const asked = `${page}|${sortBy}|${timeRange}`;
    const response = await answered(
      getPendingVerifications({ page, limit: 20, sortBy, timeRange }),
      LOAD_NO_ANSWER,
    );
    if (response.success && response.data) {
      setOrders(response.data.orders);
      setPagination(response.data.pagination);
      pendingShown.current = asked;
    } else {
      setError(response.message || "Failed to load pending verifications");
      // A refresh that fails keeps the list; a list for other filters would be the wrong one to keep
      if (pendingShown.current !== asked) {
        setOrders([]);
        setPagination(null);
      }
    }
    setLoading(false);
  }, [page, sortBy, timeRange]);

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");
    const asked = `${historyPage}|${historyStatus}`;
    const response = await answered(
      getVerificationHistory({ page: historyPage, limit: 20, status: historyStatus }),
      LOAD_NO_ANSWER,
    );
    if (response.success && response.data) {
      setHistory(response.data.history);
      setHistoryPagination(response.data.pagination);
      historyShown.current = asked;
    } else {
      setHistoryError(response.message || "Failed to load the history");
      if (historyShown.current !== asked) {
        setHistory([]);
        setHistoryPagination(null);
      }
    }
    setHistoryLoading(false);
  }, [historyPage, historyStatus]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the tab being opened; the loading flag belongs to the request
    if (tab === "pending") void fetchPending();
  }, [tab, fetchPending]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the tab being opened; the loading flag belongs to the request
    if (tab === "history") void fetchHistory();
  }, [tab, fetchHistory]);

  /**
   * Verification decisions must be reflected everywhere without a manual
   * reload — when this tab is focused again or brought to the foreground,
   * refetch the visible list (the other admin page may have verified in the
   * meantime, or this page sat open while the admin verified elsewhere).
   */
  useEffect(() => {
    const refetchIfStale = () => {
      if (document.visibilityState !== "visible") return;
      if (tab === "pending") void fetchPending();
      else void fetchHistory();
    };
    window.addEventListener("focus", refetchIfStale);
    document.addEventListener("visibilitychange", refetchIfStale);
    return () => {
      window.removeEventListener("focus", refetchIfStale);
      document.removeEventListener("visibilitychange", refetchIfStale);
    };
  }, [tab, fetchPending, fetchHistory]);

  // ── Approve / Reject ──
  const handleApprove = useCallback(
    async (order: PendingVerificationOrder) => {
      setActionBusy(true);
      const response = await answered(verifyOrderPayment(order.id, { approved: true }));

      if (response.success) {
        toast.success(`Payment approved for ${humanOrderNumber(order)} — customer notified`);
        setViewing(null);
        if (tab === "pending") void fetchPending();
        else void fetchHistory();
      } else {
        // 409 "already verified" and other backend errors surface here
        toast.error(response.message || "Could not approve the payment");
      }
      setActionBusy(false);
    },
    [fetchHistory, fetchPending, tab],
  );

  const handleReject = useCallback(
    async (order: PendingVerificationOrder, reason: string) => {
      setActionBusy(true);
      const response = await answered(
        verifyOrderPayment(order.id, { approved: false, rejectionReason: reason }),
      );

      if (response.success) {
        toast.success(`Payment rejected for ${humanOrderNumber(order)} — customer notified`);
        setViewing(null);
        if (tab === "pending") void fetchPending();
        else void fetchHistory();
      } else {
        toast.error(response.message || "Could not reject the payment");
      }
      setActionBusy(false);
    },
    [fetchHistory, fetchPending, tab],
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <h1 className="font-heading text-xl sm:text-2xl text-ibd-dark mb-1 sm:mb-2">
          Payment Verification
        </h1>
        <p className="font-body text-xs sm:text-sm text-gray-500">
          Verify bank transfers — approve to confirm the order, reject with a reason. A website
          order then asks the customer for a new receipt; a manual order just stays unpaid.
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 flex gap-2">
        <button
          onClick={() => setTab("pending")}
          className={`flex-1 sm:flex-none px-4 sm:px-6 py-2.5 rounded-xl font-body font-bold text-xs sm:text-sm transition-all ${
            tab === "pending"
              ? "bg-ibd-navy text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Pending{pagination ? ` (${pagination.total})` : ""}
        </button>
        <button
          onClick={() => setTab("history")}
          className={`flex-1 sm:flex-none px-4 sm:px-6 py-2.5 rounded-xl font-body font-bold text-xs sm:text-sm transition-all ${
            tab === "history"
              ? "bg-ibd-navy text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          History
        </button>
      </div>

      {tab === "pending" && (
        <PendingList
          orders={orders}
          pagination={pagination}
          loading={loading}
          error={error}
          onRetry={() => void fetchPending()}
          timeRange={timeRange}
          sortBy={sortBy}
          page={page}
          onTimeRangeChange={(v) => {
            setTimeRange(v);
            setPage(1);
          }}
          onSortChange={(v) => {
            setSortBy(v);
            setPage(1);
          }}
          onPageChange={setPage}
          onView={setViewing}
        />
      )}

      {tab === "history" && (
        <HistoryList
          entries={history}
          pagination={historyPagination}
          loading={historyLoading}
          error={historyError}
          onRetry={() => void fetchHistory()}
          status={historyStatus}
          page={historyPage}
          onStatusChange={(v) => {
            setHistoryStatus(v);
            setHistoryPage(1);
          }}
          onPageChange={setHistoryPage}
        />
      )}

      {/* Receipt viewer modal */}
      {viewing && (
        <ReceiptViewerModal
          order={viewing}
          busy={actionBusy}
          onClose={() => !actionBusy && setViewing(null)}
          onApprove={() => void handleApprove(viewing)}
          onReject={(reason) => void handleReject(viewing, reason)}
        />
      )}
    </div>
  );
}

// ─── Pending list (main view) ──────────────────────────────────────────

interface PendingListProps {
  orders: PendingVerificationOrder[];
  pagination: PaginationMeta | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  timeRange: (typeof TIME_RANGES)[number]["value"];
  sortBy: (typeof SORT_OPTIONS)[number]["value"];
  page: number;
  onTimeRangeChange: (v: (typeof TIME_RANGES)[number]["value"]) => void;
  onSortChange: (v: (typeof SORT_OPTIONS)[number]["value"]) => void;
  onPageChange: (p: number) => void;
  onView: (order: PendingVerificationOrder) => void;
}

function PendingList({
  orders,
  pagination,
  loading,
  error,
  onRetry,
  timeRange,
  sortBy,
  page,
  onTimeRangeChange,
  onSortChange,
  onPageChange,
  onView,
}: PendingListProps) {
  return (
    <div className="space-y-4">
      {/* Filters: time range + sort */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {TIME_RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => onTimeRangeChange(r.value)}
              disabled={loading}
              className={`px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                timeRange === r.value
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-body text-xs text-gray-400 shrink-0">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as (typeof SORT_OPTIONS)[number]["value"])}
            disabled={loading}
            className="px-3 py-2 rounded-xl font-body text-xs sm:text-sm border border-gray-200 bg-white text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error / empty / loading states */}
      {error && (
        <div className="bg-white rounded-2xl border border-red-100 p-6 text-center">
          <p className="font-body text-sm text-red-600 mb-3">{error}</p>
          {orders.length > 0 && (
            <p className="font-body text-xs text-gray-500 mb-3">
              Showing the last list that loaded.
            </p>
          )}
          <button
            onClick={onRetry}
            className="min-h-11 px-3 font-body font-bold text-sm text-ibd-navy underline"
          >
            Retry
          </button>
        </div>
      )}

      {!error && loading && <AdminCardListSkeleton label="Loading orders to verify" rows={3} />}

      {!error && !loading && orders.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
          <svg
            className="w-10 h-10 mx-auto text-gray-300 mb-3"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="font-body font-bold text-sm text-ibd-dark mb-1">Queue is clear</p>
          <p className="font-body text-xs text-gray-400">
            No bank-transfer payments waiting for verification.
          </p>
        </div>
      )}

      {/* Order cards */}
      {!loading && orders.length > 0 && (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5"
            >
              {/* Row 1: order # + amount + time ago */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                <span className="font-heading text-base text-ibd-dark">
                  {humanOrderNumber(order)}
                </span>
                <span className="font-body font-bold text-sm text-ibd-navy">
                  {formatRs(order.total)}
                </span>
                <span className="font-body text-xs text-gray-400 ml-auto">
                  {timeAgo(order.createdAt)}
                </span>
              </div>

              {/* Row 2: customer + account */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4">
                <span className="font-body font-bold text-xs text-ibd-dark">
                  {order.customer.fullName}
                </span>
                {order.customer.isGuest && (
                  <span className="font-body text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    GUEST
                  </span>
                )}
                {order.source === "MANUAL" && (
                  <span className="font-body text-[10px] font-bold text-ibd-navy bg-ibd-navy/5 border border-ibd-navy/20 px-2 py-0.5 rounded-full">
                    MANUAL
                  </span>
                )}
                <span className="font-body text-xs text-gray-400 truncate max-w-full sm:max-w-56">
                  {order.customer.email ?? "—"}
                </span>
                <span className="font-body text-xs text-gray-500 sm:ml-auto">
                  Account:{" "}
                  <span className="font-bold text-ibd-dark">
                    {ACCOUNT_LABELS[order.paymentAccountUsed ?? ""] ??
                      order.paymentAccountUsed ??
                      "—"}
                  </span>
                </span>
              </div>

              {/* Row 3: actions */}
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={() => onView(order)}
                  className="flex-1 sm:flex-none px-4 py-2.5 bg-gray-100 text-gray-700 font-body font-bold text-xs rounded-xl hover:bg-gray-200 transition-all text-center"
                >
                  {order.source === "MANUAL" ? "Review Payment" : "View Receipt"}
                </button>
                <button
                  onClick={() => onView(order)}
                  className="flex-1 sm:flex-none px-4 py-2.5 bg-green-600 text-white font-body font-bold text-xs rounded-xl hover:bg-green-700 transition-all text-center"
                >
                  ✓ Approve
                </button>
                <button
                  onClick={() => onView(order)}
                  className="flex-1 sm:flex-none px-4 py-2.5 bg-red-600 text-white font-body font-bold text-xs rounded-xl hover:bg-red-700 transition-all text-center"
                >
                  ✗ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 flex items-center justify-between">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || loading}
            className="px-4 py-2 rounded-xl font-body font-bold text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-body text-xs text-gray-500">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </span>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pagination.totalPages || loading}
            className="px-4 py-2 rounded-xl font-body font-bold text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Verification history tab ─────────────────────────────────────────

interface HistoryListProps {
  entries: VerificationHistoryEntry[];
  pagination: PaginationMeta | null;
  loading: boolean;
  status: "all" | "approved" | "rejected";
  page: number;
  onStatusChange: (v: "all" | "approved" | "rejected") => void;
  onPageChange: (p: number) => void;
  error: string;
  onRetry: () => void;
}

const HISTORY_FILTERS = [
  { value: "all", label: "All" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
] as const;

function HistoryList({
  entries,
  pagination,
  loading,
  status,
  page,
  onStatusChange,
  onPageChange,
  error,
  onRetry,
}: HistoryListProps) {
  return (
    <div className="space-y-4">
      {/* Status filter */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4">
        <div className="flex flex-wrap gap-2">
          {HISTORY_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => onStatusChange(f.value)}
              disabled={loading}
              className={`px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                status === f.value
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-white rounded-2xl border border-red-100 p-6 text-center">
          <p className="font-body text-sm text-red-600 mb-3">{error}</p>
          {entries.length > 0 && (
            <p className="font-body text-xs text-gray-500 mb-3">
              Showing the last list that loaded.
            </p>
          )}
          <button
            onClick={onRetry}
            className="min-h-11 px-3 font-body font-bold text-sm text-ibd-navy underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading && <AdminCardListSkeleton label="Loading orders to verify" rows={3} />}

      {!error && !loading && entries.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
          <p className="font-body font-bold text-sm text-ibd-dark mb-1">No verifications yet</p>
          <p className="font-body text-xs text-gray-400">
            Approved and rejected payments will appear here.
          </p>
        </div>
      )}

      {!loading && entries.length > 0 && (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.paymentId}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                <span className="font-heading text-base text-ibd-dark">
                  {humanOrderNumber(entry)}
                </span>
                <span
                  className={`font-body text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    entry.status === "approved"
                      ? "bg-green-50 text-green-700 border-green-200"
                      : "bg-red-50 text-red-700 border-red-200"
                  }`}
                >
                  {entry.status === "approved" ? "APPROVED" : "REJECTED"}
                </span>
                <span className="font-body font-bold text-sm text-ibd-navy ml-auto">
                  {formatRs(entry.amount)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                <span className="font-body font-bold text-xs text-ibd-dark">
                  {entry.customer.fullName}
                </span>
                {entry.customer.isGuest && (
                  <span className="font-body text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    GUEST
                  </span>
                )}
                <span className="font-body text-xs text-gray-400 truncate max-w-full sm:max-w-56">
                  {entry.customer.email ?? "—"}
                </span>
              </div>

              {entry.status === "rejected" && entry.rejectedReason && (
                <p className="font-body text-xs text-red-600 mb-2">
                  Reason: {entry.rejectedReason}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-xs text-gray-400">
                <span>
                  Verified:{" "}
                  {entry.verifiedAt
                    ? new Date(entry.verifiedAt).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "—"}
                </span>
                {entry.verifiedBy && <span className="truncate">By: {entry.verifiedBy}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 flex items-center justify-between">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || loading}
            className="px-4 py-2 rounded-xl font-body font-bold text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-body text-xs text-gray-500">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </span>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pagination.totalPages || loading}
            className="px-4 py-2 rounded-xl font-body font-bold text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
