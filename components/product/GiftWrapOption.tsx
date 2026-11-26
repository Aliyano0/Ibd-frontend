"use client";

import { useId } from "react";
import { Gift } from "lucide-react";
import { formatRs } from "@/lib/shipping";
import { GIFT_MESSAGE_MAX, GIFT_WRAP_NOTE } from "@/lib/giftWrap";

/**
 * Gift wrap choice (spec 045 Phase 5). Rendered only when the owner has switched the feature on AND the product
 * allows it — the caller decides; this is just the control. One fee per product line whatever the quantity.
 */
export default function GiftWrapOption({
  fee,
  checked,
  message,
  onCheckedChange,
  onMessageChange,
  compact = false,
}: {
  fee: number;
  checked: boolean;
  message: string;
  onCheckedChange: (checked: boolean) => void;
  onMessageChange: (message: string) => void;
  /** Tighter spacing for the cart */
  compact?: boolean;
}) {
  const id = useId();

  return (
    <div className={`rounded-xl border border-gray-200 bg-ibd-cream ${compact ? "p-3" : "p-4"}`}>
      <label htmlFor={`${id}-wrap`} className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          id={`${id}-wrap`}
          type="checkbox"
          checked={checked}
          onChange={(e) => onCheckedChange(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-ibd-navy"
        />
        <span className="min-w-0">
          <span className="font-body flex items-center gap-2 text-sm font-semibold text-ibd-dark">
            <Gift className="h-4 w-4 shrink-0 text-ibd-navy" aria-hidden="true" />
            Gift wrap this item
            <span className="font-normal text-gray-600">+{formatRs(fee)}</span>
          </span>
          <span className="font-body mt-0.5 block text-xs leading-snug text-gray-600">
            {GIFT_WRAP_NOTE} One fee per item, however many you buy.
          </span>
        </span>
      </label>

      {checked && (
        <div className="mt-2 pl-8">
          <label
            htmlFor={`${id}-msg`}
            className="font-body mb-1 block text-xs font-semibold text-ibd-dark"
          >
            Message on the gift tag <span className="font-normal text-gray-500">(optional)</span>
          </label>
          <textarea
            id={`${id}-msg`}
            value={message}
            maxLength={GIFT_MESSAGE_MAX}
            rows={2}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="e.g. Happy birthday, Sara!"
            className="font-body w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-ibd-dark focus:border-ibd-navy focus:outline-2 focus:outline-ibd-navy/30"
          />
          <p className="font-body mt-1 text-right text-xs text-gray-500" aria-live="polite">
            {message.length}/{GIFT_MESSAGE_MAX}
          </p>
        </div>
      )}
    </div>
  );
}
