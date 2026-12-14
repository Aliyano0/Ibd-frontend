"use client";

import {
  ORDER_STATUSES,
  PAYMENT_LABELS,
  PAYMENT_METHOD_LABELS,
  statusLabel,
  type OrderFilterValues,
} from "@/lib/orderFilters";

const selectCls =
  "min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2 font-body text-sm text-ibd-dark outline-none transition focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20";

/** Payment, status and payment-method filters (spec 062). `withStatus={false}` where the screen has status buttons. */
export default function OrderFilterSelects({
  value,
  onChange,
  withStatus = true,
  className = "grid grid-cols-1 gap-2 sm:grid-cols-3",
}: {
  value: OrderFilterValues;
  onChange: (next: OrderFilterValues) => void;
  withStatus?: boolean;
  className?: string;
}) {
  const set = (patch: Record<string, string>) => {
    const next: Record<string, string | undefined> = { ...value, ...patch };
    for (const key of Object.keys(next)) if (!next[key]) delete next[key];
    onChange(next as OrderFilterValues);
  };
  return (
    <div className={className}>
      <select
        aria-label="Payment"
        value={value.payment ?? ""}
        onChange={(e) => set({ payment: e.target.value })}
        className={selectCls}
      >
        <option value="">Payment: any</option>
        {Object.entries(PAYMENT_LABELS).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      {withStatus && (
        <select
          aria-label="Order status"
          value={value.status ?? ""}
          onChange={(e) => set({ status: e.target.value })}
          className={selectCls}
        >
          <option value="">Status: any</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </select>
      )}
      <select
        aria-label="Payment method"
        value={value.paymentMethod ?? ""}
        onChange={(e) => set({ paymentMethod: e.target.value })}
        className={selectCls}
      >
        <option value="">Method: any</option>
        {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
