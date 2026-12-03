"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Shipment } from "@/types/api";
import { isHttpsUrl } from "@/lib/courier";

/**
 * Spec 052 §2 — the customer-facing courier block. Nothing is rendered without a shipment,
 * the number can be copied, and a tracking link is only ever an https:// address.
 */
export default function ShipmentDetails({
  shipment,
  className = "",
}: {
  shipment?: Shipment | null;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  if (!shipment) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shipment.trackingNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (insecure context / denied permission); the number stays visible.
    }
  };

  return (
    <div
      data-testid="shipment-details"
      className={`min-w-0 max-w-full overflow-hidden rounded-xl border border-gray-100 bg-white p-4 ${className}`}
    >
      <p className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-2">
        Courier
      </p>
      <div className="min-w-0 space-y-2">
        <p className="font-body text-sm text-gray-600">
          Courier name:{" "}
          <strong className="font-bold text-ibd-dark break-words">{shipment.courierName}</strong>
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="min-w-0 font-body text-sm text-gray-600">
            Tracking number:{" "}
            <strong className="font-bold text-ibd-dark break-all">{shipment.trackingNumber}</strong>
          </p>
          <button
            type="button"
            onClick={() => void copy()}
            aria-label="Copy tracking number"
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-body text-xs font-bold text-ibd-navy hover:bg-gray-50"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        {isHttpsUrl(shipment.trackingUrl) && (
          <a
            href={shipment.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center rounded-lg bg-ibd-navy px-3 py-1.5 font-body text-xs font-bold text-white hover:bg-ibd-dark"
          >
            Track parcel
          </a>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? "Tracking number copied" : ""}
      </span>
    </div>
  );
}
