"use client";

import { useState } from "react";
import Link from "next/link";
import { getDashboardOrders } from "@/app/actions/admin";
import OrderFilterSelects from "@/components/admin/OrderFilterSelects";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { useReport } from "@/hooks/useReport";
import {
  hasOrderFilter,
  orderFilterQuery,
  paymentNote,
  type OrderFilterValues,
} from "@/lib/orderFilters";
import { humanOrderNumber } from "@/lib/orderNumber";
import { STATUS_BADGE, STATUS_LABELS, UNKNOWN_STATUS_BADGE } from "@/lib/orderStatus";
import { formatRs } from "@/lib/shipping";
import type { DashboardOrders as DashboardOrdersAnswer } from "@/types/api";

type Row = DashboardOrdersAnswer["orders"][number];

/**
 * The dashboard's orders, with payment, status and method filters (spec 062): "what has been delivered and not paid
 * for?" is answered here, with how many orders match and what they add up to.
 */
export default function DashboardOrders({ latest }: { latest: Row[] }) {
  const [filter, setFilter] = useState<OrderFilterValues>({});
  const query = orderFilterQuery(filter);
  const filtered = hasOrderFilter(filter);

  return (
    <section
      aria-labelledby="recent-heading"
      className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2
          id="recent-heading"
          className="font-body text-sm font-bold uppercase tracking-widest text-ibd-dark"
        >
          {filtered ? "Filtered orders" : "Latest orders"}
        </h2>
        <Link
          href={`/admin/orders${query ? `?${query}` : ""}`}
          className="font-body inline-flex min-h-8 items-center text-xs font-bold text-ibd-navy hover:underline"
        >
          {filtered ? "See all of these →" : "All orders →"}
        </Link>
      </div>
      <OrderFilterSelects
        value={filter}
        onChange={setFilter}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-2 lg:[&>select:first-child]:col-span-2"
      />
      {filtered ? (
        <Filtered key={query} filter={filter} query={query} onClear={() => setFilter({})} />
      ) : (
        <OrderRows orders={latest} empty="No orders yet." />
      )}
    </section>
  );
}

function Filtered({
  filter,
  query,
  onClear,
}: {
  filter: OrderFilterValues;
  query: string;
  onClear: () => void;
}) {
  const { data, error, retry } = useReport(query, () => getDashboardOrders(filter));
  if (error) {
    return (
      <div className="py-6 text-center">
        <p role="alert" className="font-body text-sm text-gray-700">
          {error}
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-3 min-h-11 rounded-xl bg-ibd-navy px-5 font-body text-sm font-bold text-white hover:bg-ibd-dark"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!data) {
    return (
      <SkeletonRegion label="Loading orders" className="mt-3 space-y-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </SkeletonRegion>
    );
  }
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ibd-cream px-4 py-2">
        <p role="status" className="font-body text-sm text-ibd-dark">
          <strong>{data.count}</strong> {data.count === 1 ? "order" : "orders"} ·{" "}
          <strong>{formatRs(data.total)}</strong>
        </p>
        <button
          type="button"
          onClick={onClear}
          className="min-h-9 font-body text-xs font-bold text-ibd-navy underline"
        >
          Clear filters
        </button>
      </div>
      <OrderRows orders={data.orders} empty="No orders match these filters." />
      {data.count > data.orders.length && (
        <p className="mt-2 font-body text-xs text-gray-600">
          Showing the newest {data.orders.length}.
        </p>
      )}
    </>
  );
}

function OrderRows({ orders, empty }: { orders: Row[]; empty: string }) {
  if (orders.length === 0) {
    return <p className="font-body mt-4 text-sm text-gray-600">{empty}</p>;
  }
  return (
    <ul className="mt-1 divide-y divide-gray-100">
      {orders.map((o) => {
        const payment = paymentNote(o);
        return (
          <li key={o.id}>
            <Link
              href={`/admin/orders?order=${encodeURIComponent(o.id)}`}
              className="flex items-center gap-3 py-3 hover:bg-ibd-cream focus-visible:outline-2 focus-visible:outline-ibd-navy sm:-mx-2 sm:rounded-lg sm:px-2"
            >
              <div className="min-w-0 flex-1">
                <p className="font-body truncate text-sm font-bold text-ibd-dark">
                  {humanOrderNumber(o)}{" "}
                  <span className="font-normal text-gray-600">· {o.customerName}</span>
                </p>
                <p className="font-body text-xs text-gray-600">
                  {o.itemCount} {o.itemCount === 1 ? "item" : "items"} ·{" "}
                  {new Date(o.createdAt).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                    timeZone: "Asia/Karachi",
                  })}
                </p>
                {payment && (
                  <p
                    className={`font-body text-xs font-bold ${payment.collected ? "text-ibd-sage" : "text-ibd-clay-dark"}`}
                  >
                    {payment.label}
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right">
                <p className="font-body text-sm font-bold text-ibd-navy">{formatRs(o.total)}</p>
                <span
                  className={`font-body inline-block rounded-full border px-2 py-0.5 text-xs font-bold ${STATUS_BADGE[o.status] ?? UNKNOWN_STATUS_BADGE}`}
                >
                  {STATUS_LABELS[o.status] ?? o.status}
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
