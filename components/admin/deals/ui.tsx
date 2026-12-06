"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { STATUS_LABELS, type DealStatus } from "@/lib/deals";

/** Small building blocks shared by the deals dashboard (frontend spec 054 FE 1). */

export const inputClass =
  "w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy disabled:bg-gray-50 disabled:text-gray-500";

export const labelClass =
  "block font-body font-bold text-xs uppercase tracking-wider text-gray-500 mb-2";

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 font-body text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

const STATUS_CLASSES: Record<DealStatus, string> = {
  live: "bg-green-100 text-green-700",
  scheduled: "bg-blue-100 text-blue-700",
  ended: "bg-gray-100 text-gray-600",
  off: "bg-amber-100 text-amber-800",
  typeOff: "bg-amber-100 text-amber-800",
  archived: "bg-gray-100 text-gray-500",
};

export function StatusBadge({ status }: { status: DealStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 font-body text-xs font-bold ${STATUS_CLASSES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

/** An on/off control. 44px tall touch area on phones. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="-m-2 inline-flex h-11 w-14 items-center justify-center disabled:opacity-50"
    >
      <span
        className={`relative inline-block h-6 w-11 rounded-full transition-colors ${
          checked ? "bg-green-600" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </span>
    </button>
  );
}

/** A full-height sheet on phones, a centred card from `sm` up. Closes on Escape and on the backdrop. */
export function DealModal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex max-h-full w-full flex-col bg-white shadow-xl sm:rounded-2xl ${
          wide ? "sm:max-w-3xl" : "sm:max-w-xl"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-6">
          <h2 className="font-body text-lg font-bold text-ibd-dark sm:text-xl">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-2 flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // In a long form on a phone the message sits below the visible part; bring it into view.
  useEffect(() => {
    if (message) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [message]);
  if (!message) return null;
  return (
    <div
      ref={ref}
      role="alert"
      className="scroll-mb-40 rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-body text-sm text-red-700"
    >
      {message}
    </div>
  );
}

/** The two date fields of a deal or campaign (spec 058 F8). Labels and hints are the caller's, they differ by deal. */
export function DealDateRange({
  idPrefix,
  startsAt,
  endsAt,
  onStartsAt,
  onEndsAt,
  startLabel,
  startHint,
  endLabel,
  endHint,
}: {
  idPrefix: string;
  startsAt: string;
  endsAt: string;
  onStartsAt: (value: string) => void;
  onEndsAt: (value: string) => void;
  startLabel: string;
  startHint?: string | undefined;
  endLabel: string;
  endHint?: string | undefined;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label={startLabel}
        htmlFor={`${idPrefix}-starts`}
        {...(startHint === undefined ? {} : { hint: startHint })}
      >
        <input
          id={`${idPrefix}-starts`}
          type="datetime-local"
          value={startsAt}
          onChange={(e) => onStartsAt(e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field
        label={endLabel}
        htmlFor={`${idPrefix}-ends`}
        {...(endHint === undefined ? {} : { hint: endHint })}
      >
        <input
          id={`${idPrefix}-ends`}
          type="datetime-local"
          value={endsAt}
          onChange={(e) => onEndsAt(e.target.value)}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

/** The frame of an API preview, with its headline (spec 058 F8). `aria-live` tells screen readers when it changes. */
export function PreviewFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      className="space-y-4 rounded-xl border border-ibd-navy/20 bg-ibd-cream/40 p-4"
      aria-live="polite"
    >
      <p className="font-body text-sm font-bold text-ibd-dark">{title}</p>
      {children}
    </div>
  );
}

/** Shown under a preview once the form was changed after it (spec 058 F8). `what` is "sale", "deal" or "kit". */
export function StalePreviewNote({ what }: { what: string }) {
  return (
    <p role="status" className="mt-2 font-body text-xs text-amber-700">
      {`You changed the ${what} after this preview. Preview again before saving.`}
    </p>
  );
}
