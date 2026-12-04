"use client";

/**
 * Shared confirmation modal.
 *
 * Replaces `window.confirm` everywhere — native dialogs are unstyled, block the
 * main thread and cannot show brand copy or a busy state. The visual language
 * mirrors the approve-confirm dialog in the admin receipt viewer (overlay +
 * white card + Cancel/Confirm pair) so every confirmation in the app reads the
 * same.
 *
 * Usage:
 *   <ConfirmDialog
 *     open={open}
 *     title="Mark Payment Collected"
 *     message="…"
 *     confirmLabel="Mark Collected"
 *     tone="green"
 *     busy={updating}
 *     onConfirm={handleConfirm}
 *     onCancel={() => setOpen(false)}
 *   />
 */

import { useEffect } from "react";

type ConfirmTone = "green" | "red" | "navy";

const CONFIRM_CLASSES: Record<ConfirmTone, string> = {
  green: "bg-green-600 text-white hover:bg-green-700",
  red: "bg-red-600 text-white hover:bg-red-700",
  navy: "bg-ibd-navy text-white hover:bg-ibd-dark",
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** Body copy — plain text, rendered as-is; line breaks are kept */
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Confirm-button colour: green = approval, red = destructive, navy = neutral */
  tone?: ConfirmTone;
  /** True while the confirmed action is in flight — disables buttons, shows a spinner */
  busy?: boolean;
  /** For a message with nothing to decide: only the confirm button is shown */
  hideCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "navy",
  busy = false,
  hideCancel = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  // Esc cancels — matches the receipt viewer's keyboard behaviour.
  useEffect(() => {
    if (!open || busy) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={() => !busy && onCancel()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-dialog-title" className="font-heading text-base text-ibd-dark mb-2">
          {title}
        </h3>
        <p className="font-body text-sm text-gray-600 mb-5 max-h-[50vh] overflow-y-auto whitespace-pre-line wrap-break-word">
          {message}
        </p>
        <div className="flex gap-3">
          {!hideCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`flex-1 px-4 py-2.5 font-body font-bold text-sm rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${
              CONFIRM_CLASSES[tone]
            }`}
          >
            {busy && (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
