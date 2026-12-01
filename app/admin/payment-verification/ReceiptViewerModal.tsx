"use client";

/**
 * Receipt Viewer Modal (Spec 039 — Feature 7)
 *
 * Large receipt preview (image, or PDF download link) + sidebar with order
 * number, customer, items, expected amount and account details.
 * Actions: Approve (confirm dialog) / Reject (reason modal with quick-selects
 * + custom reason).
 * Keyboard shortcuts — `A` approve, `R` reject, `Esc` close — are desktop only
 * (disabled on touch devices, per spec).
 *
 * The signed receipt URL (1h TTL) comes from the list fetch and is never cached.
 */

import { formatRs } from "@/lib/shipping";
import { useEffect, useState } from "react";
import { humanOrderNumber } from "@/lib/orderNumber";
import { motion } from "motion/react";
import type { PendingVerificationOrder } from "@/types/api";
import { REJECT_QUICK_REASONS } from "./rejectReasons";

const ACCOUNT_LABELS: Record<string, string> = {
  bank: "Bank Account",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
  nayapay: "Nayapay",
};

interface ReceiptViewerModalProps {
  order: PendingVerificationOrder;
  /** True while an approve/reject request is in flight */
  busy: boolean;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
}

export function ReceiptViewerModal({
  order,
  busy,
  onClose,
  onApprove,
  onReject,
}: ReceiptViewerModalProps) {
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pointerFine, setPointerFine] = useState(false);

  // Keyboard shortcuts are desktop-only (spec: disabled on touch)
  useEffect(() => {
    setPointerFine(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  useEffect(() => {
    if (!pointerFine) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (busy) return;
        if (rejectOpen) {
          setRejectOpen(false);
          return;
        }
        if (confirmApprove) {
          setConfirmApprove(false);
          return;
        }
        onClose();
        return;
      }

      if (busy || rejectOpen || confirmApprove) return;

      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "TEXTAREA" || target.tagName === "INPUT" || target.isContentEditable);
      if (typing) return;

      const key = e.key.toLowerCase();
      if (key === "a") setConfirmApprove(true);
      if (key === "r") setRejectOpen(true);
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [busy, confirmApprove, onClose, pointerFine, rejectOpen]);

  const accountLabel =
    ACCOUNT_LABELS[order.paymentAccountUsed ?? ""] ?? order.paymentAccountUsed ?? "—";
  const isPdf = !!order.receiptUrl && order.receiptUrl.toLowerCase().split("?")[0].endsWith(".pdf");

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => !busy && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt for order ${humanOrderNumber(order)}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="relative bg-white w-full sm:rounded-2xl rounded-t-2xl shadow-xl max-w-4xl max-h-[95vh] sm:max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 shrink-0">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg text-ibd-dark truncate">
              {order.source === "MANUAL" ? "Payment Review" : "Receipt Review"} —{" "}
              {humanOrderNumber(order)}
            </h2>
            {pointerFine && (
              <p className="font-body text-[11px] text-gray-400 hidden sm:block">
                Shortcuts: A = approve · R = reject · Esc = close
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50 shrink-0"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body — two-pane on lg+, single column below */}
        <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Receipt preview */}
          <div className="lg:flex-1 bg-gray-50 flex items-center justify-center p-4 min-h-60 lg:min-h-0 lg:overflow-auto">
            {!order.receiptUrl ? (
              <p className="font-body text-sm text-gray-500">
                {order.source === "MANUAL"
                  ? "Manual order — the shop recorded this transfer itself, so there is no receipt."
                  : "No receipt available."}
              </p>
            ) : isPdf ? (
              <div className="text-center">
                <svg
                  className="w-16 h-16 mx-auto text-red-500 mb-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                </svg>
                <p className="font-body font-bold text-sm text-ibd-dark mb-3">PDF receipt</p>
                <a
                  href={order.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-5 py-2.5 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
                >
                  Open / Download PDF
                </a>
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={order.receiptUrl}
                alt={`Payment receipt for order ${humanOrderNumber(order)}`}
                className="max-w-full lg:max-h-[65vh] object-contain rounded-xl shadow-sm"
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:w-80 shrink-0 lg:border-l border-t lg:border-t-0 border-gray-100 p-4 sm:p-5 lg:overflow-y-auto">
            <div className="space-y-4">
              <div>
                <p className="font-body text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Order
                </p>
                <p className="font-heading text-base text-ibd-dark">{humanOrderNumber(order)}</p>
              </div>

              <div>
                <p className="font-body text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Customer
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-body font-bold text-sm text-ibd-dark">
                    {order.customer.fullName}
                  </span>
                  {order.customer.isGuest && (
                    <span className="font-body text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      GUEST
                    </span>
                  )}
                </div>
                <p className="font-body text-xs text-gray-500 break-all">
                  {order.customer.email ?? "—"}
                </p>
              </div>

              <div>
                <p className="font-body text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Items
                </p>
                <ul className="space-y-1">
                  {order.items.map((item, index) => (
                    <li
                      key={`${item.productName}-${index}`}
                      className="font-body text-xs text-ibd-dark flex justify-between gap-3"
                    >
                      <span className="min-w-0 truncate">
                        {item.productName}
                        {item.variantName ? ` (${item.variantName})` : ""} × {item.quantity}
                      </span>
                      <span className="text-gray-500 shrink-0">{formatRs(item.price)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-ibd-light/40 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-body text-xs text-gray-500">Expected amount</span>
                  <span className="font-body font-bold text-base text-ibd-navy">
                    {formatRs(order.total)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-xs text-gray-500">Account used</span>
                  <span className="font-body font-bold text-xs text-ibd-dark">{accountLabel}</span>
                </div>
                {order.receiptUploadedAt && (
                  <div className="flex items-center justify-between">
                    <span className="font-body text-xs text-gray-500">Uploaded</span>
                    <span className="font-body text-xs text-ibd-dark">
                      {new Date(order.receiptUploadedAt).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-body text-xs text-gray-500">Placed</span>
                  <span className="font-body text-xs text-ibd-dark">
                    {new Date(order.createdAt).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop actions */}
            <div className="hidden sm:flex gap-3 mt-5">
              <button
                type="button"
                onClick={() => setConfirmApprove(true)}
                disabled={busy}
                className="flex-1 px-4 py-2.5 bg-green-600 text-white font-body font-bold text-sm rounded-xl hover:bg-green-700 transition-all disabled:opacity-50"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => setRejectOpen(true)}
                disabled={busy}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white font-body font-bold text-sm rounded-xl hover:bg-red-700 transition-all disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        </div>

        {/* Mobile sticky action bar */}
        <div className="sm:hidden shrink-0 border-t border-gray-100 p-3 flex gap-3 bg-white">
          <button
            type="button"
            onClick={() => setConfirmApprove(true)}
            disabled={busy}
            className="flex-1 px-4 py-3 bg-green-600 text-white font-body font-bold text-sm rounded-xl hover:bg-green-700 transition-all disabled:opacity-50"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => setRejectOpen(true)}
            disabled={busy}
            className="flex-1 px-4 py-3 bg-red-600 text-white font-body font-bold text-sm rounded-xl hover:bg-red-700 transition-all disabled:opacity-50"
          >
            Reject
          </button>
        </div>
        {/* Approve confirmation */}
        {confirmApprove && (
          <div
            className="absolute inset-0 z-10 bg-black/40 flex items-center justify-center p-4"
            onClick={() => !busy && setConfirmApprove(false)}
          >
            <div
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-heading text-base text-ibd-dark mb-2">Confirm Approval</h3>
              <p className="font-body text-sm text-gray-600 mb-5">
                Confirm approval for {formatRs(order.total)}? The order will be confirmed and the
                customer notified by email.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmApprove(false)}
                  disabled={busy}
                  className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onApprove}
                  disabled={busy}
                  className="flex-1 px-4 py-2.5 bg-green-600 text-white font-body font-bold text-sm rounded-xl hover:bg-green-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {busy && (
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  )}
                  {busy ? "Approving…" : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reject reason modal */}
        {rejectOpen && (
          <div
            className="absolute inset-0 z-10 bg-black/40 flex items-center justify-center p-4"
            onClick={() => !busy && setRejectOpen(false)}
          >
            <div
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-heading text-base text-ibd-dark mb-2">Reject Payment</h3>
              <p className="font-body text-xs text-gray-500 mb-4">
                The customer will be emailed this reason along with their receipt and a link to
                upload a new one.
              </p>

              <div className="flex flex-wrap gap-2 mb-3">
                {REJECT_QUICK_REASONS.map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => setReason(quick)}
                    disabled={busy}
                    className={`px-3 py-1.5 rounded-full font-body text-xs font-bold border transition-all disabled:opacity-50 ${
                      reason === quick
                        ? "bg-ibd-navy text-white border-ibd-navy"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {quick}
                  </button>
                ))}
              </div>

              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Reason (or write a custom one)…"
                disabled={busy}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 font-body text-sm text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all resize-none disabled:opacity-50"
              />

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setRejectOpen(false)}
                  disabled={busy}
                  className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onReject(reason.trim())}
                  disabled={busy || reason.trim().length === 0}
                  className={`flex-1 px-4 py-2.5 font-body font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 ${
                    reason.trim().length > 0 && !busy
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                  }`}
                >
                  {busy && (
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  )}
                  {busy ? "Rejecting…" : "Reject Payment"}
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
