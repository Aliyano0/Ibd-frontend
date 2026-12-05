"use client";

/**
 * Receipt Re-Upload Modal (Spec 039 — Features 5 & 6)
 *
 * Shown when a bank-transfer payment was rejected (or a receipt is missing).
 * Uploads a new receipt (receiptToken) and submits it via
 * POST /api/orders/:orderId/receipt — order returns to PENDING and re-enters
 * the admin verification queue. Ownership: JWT (authenticated) or guestEmail.
 */

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { reUploadOrderReceipt } from "@/app/actions/payment";
import { getCSRFTokenPair } from "@/app/actions/csrf";
import { getRateLimitMessage } from "@/lib/errors";
import { ReceiptUpload } from "@/app/(protected)/checkout/components/ReceiptUpload";

interface ReceiptReUploadModalProps {
  orderId: string;
  /** Required for guest re-upload (track-order) — matched against order.guestEmail */
  guestEmail?: string;
  open: boolean;
  onClose: () => void;
  /** Called after a successful re-upload (refresh the order list / status) */
  onSuccess: () => void;
}

export function ReceiptReUploadModal({
  orderId,
  guestEmail,
  open,
  onClose,
  onSuccess,
}: ReceiptReUploadModalProps) {
  const [receiptToken, setReceiptToken] = useState<string | null>(null);
  const [fileType, setFileType] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitErrorTitle, setSubmitErrorTitle] = useState<string | null>(null);

  // Reset local state whenever the modal is (re)opened (adjusted during render)
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setReceiptToken(null);
      setFileType("");
      setSubmitError(null);
      setSubmitErrorTitle(null);
      setSubmitting(false);
    }
  }

  // Esc closes the modal
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose, submitting]);

  const handleSubmit = async () => {
    if (!receiptToken) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      // Guests need the CSRF pair forwarded as headers by the server action
      // (fetched server-side — browser→backend calls don't pass headers on the
      // deployment target). Authenticated users skip CSRF via their Bearer token.
      const csrf = await getCSRFTokenPair();

      const response = await reUploadOrderReceipt(
        orderId,
        receiptToken,
        guestEmail,
        csrf?.token,
        csrf?.signature,
      );

      if (response.success) {
        onSuccess();
        onClose();
      } else {
        const rateLimited = response.error?.code === "RATE_LIMIT_EXCEEDED";
        setSubmitErrorTitle(rateLimited ? "Too many upload attempts" : "Could not submit receipt");
        setSubmitError(
          rateLimited
            ? getRateLimitMessage(response.error?.details)
            : response.message || "Could not submit the new receipt. Please try again.",
        );
      }
    } catch (error) {
      console.error("[ReceiptReUpload] No answer:", error);
      setSubmitErrorTitle("Could not submit receipt");
      setSubmitError("We could not reach the shop. Check your connection and try again.");
    } finally {
      setSubmitting(false); // the window cannot be closed while this is set
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => !submitting && onClose()}
          role="dialog"
          aria-modal="true"
          aria-label="Upload new payment receipt"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-1">
              <h2 className="font-heading text-lg text-ibd-dark">Upload New Receipt</h2>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                aria-label="Close"
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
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
            <p className="font-body text-xs text-gray-500 mb-5">
              Upload a new transfer receipt. Your order will go back into the verification queue and
              an admin will review it again.
            </p>

            <ReceiptUpload
              receiptToken={receiptToken}
              onUploadSuccess={(token, meta) => {
                setReceiptToken(token);
                setFileType(meta.fileType);
              }}
              onRemove={() => setReceiptToken(null)}
              uploading={false}
              error={submitError}
              errorTitle={submitErrorTitle}
            />

            <div className="flex gap-3 mt-5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!receiptToken || submitting}
                className={`flex-1 px-4 py-2.5 font-body font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 ${
                  receiptToken && !submitting
                    ? "bg-ibd-navy text-white hover:bg-ibd-navy/90"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
              >
                {submitting && (
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                )}
                {submitting ? "Submitting…" : "Submit Receipt"}
              </button>
            </div>

            {/* fileType kept for context/debug display parity with the upload response */}
            <span className="sr-only">{fileType}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
