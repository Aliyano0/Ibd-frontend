"use client";

import { useState } from "react";
import Link from "next/link";
import { generateSalesReport } from "@/app/actions/admin";
import OrderFilterSelects from "@/components/admin/OrderFilterSelects";
import { useReport } from "@/hooks/useReport";
import {
  PAYMENT_METHOD_LABELS,
  orderFilterQuery,
  paymentNote,
  statusLabel,
  type OrderFilterValues,
} from "@/lib/orderFilters";
import { humanOrderNumber } from "@/lib/orderNumber";
import { STATUS_BADGE, UNKNOWN_STATUS_BADGE } from "@/lib/orderStatus";
import type { ReportDates } from "@/lib/reportPeriods";
import { formatRs } from "@/lib/shipping";
import type { PaymentMethod, SalesReport } from "@/types/api";
import {
  DownloadCsvButton,
  ReportError,
  ReportLoading,
  ReportTable,
  ReportTiles,
  karachiDate,
  type ReportColumn,
} from "./ReportParts";

const methodLabel = (method: string) => PAYMENT_METHOD_LABELS[method as PaymentMethod] ?? method;

const COLUMNS: ReportColumn<SalesReport["orders"][number]>[] = [
  {
    header: "Order",
    title: true,
    cell: (o) => (
      <Link
        href={`/admin/orders?order=${encodeURIComponent(o.id)}`}
        className="inline-flex min-h-8 items-center font-bold text-ibd-navy hover:underline"
      >
        {humanOrderNumber(o)}
      </Link>
    ),
  },
  { header: "Date", cell: (o) => karachiDate(o.createdAt, true) },
  { header: "Customer", cell: (o) => o.customerName },
  {
    header: "Status",
    cell: (o) => (
      <span
        className={`inline-block rounded-full border px-2 py-0.5 text-xs font-bold ${STATUS_BADGE[o.status] ?? UNKNOWN_STATUS_BADGE}`}
      >
        {statusLabel(o.status)}
      </span>
    ),
  },
  {
    header: "Payment",
    cell: (o) => {
      const note = paymentNote(o);
      return (
        <>
          {methodLabel(o.paymentMethod)}
          {note && (
            <span
              className={`block text-xs font-bold ${note.collected ? "text-ibd-sage" : "text-ibd-clay-dark"}`}
            >
              {note.label}
            </span>
          )}
        </>
      );
    },
  },
  { header: "Items", right: true, cell: (o) => o.itemCount },
  { header: "Total", right: true, cell: (o) => <strong>{formatRs(o.totalAmount)}</strong> },
];

export default function SalesTab({ dates }: { dates: ReportDates }) {
  const [filter, setFilter] = useState<OrderFilterValues>({});
  const { data, error, retry } = useReport(
    `${dates.startDate}|${dates.endDate}|${orderFilterQuery(filter)}`,
    () => generateSalesReport(dates, filter),
  );
  const counts = (entries: Record<string, number>, label: (key: string) => string) =>
    Object.entries(entries)
      .sort((a, b) => b[1] - a[1])
      .map(([key, count]) => (
        <li
          key={key}
          className="rounded-full border border-gray-200 bg-white px-3 py-1 font-body text-xs text-gray-700"
        >
          {label(key)} <strong className="text-ibd-dark">{count}</strong>
        </li>
      ));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <OrderFilterSelects
          value={filter}
          onChange={setFilter}
          className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3"
        />
        <DownloadCsvButton request={{ type: "sales", ...dates, ...filter }} />
      </div>

      {error ? (
        <ReportError message={error} onRetry={retry} />
      ) : !data ? (
        <ReportLoading label="Loading the sales report" />
      ) : (
        <>
          <ReportTiles
            tiles={[
              {
                label: "Revenue",
                value: formatRs(data.summary.totalRevenue),
                note: `From ${data.summary.revenueOrders} of ${data.summary.totalOrders} orders`,
              },
              {
                label: "Average order",
                value: formatRs(Math.round(data.summary.averageOrderValue)),
              },
              { label: "Collected", value: formatRs(data.summary.collected), note: "Already paid" },
              {
                label: "Not collected",
                value: formatRs(data.summary.uncollected),
                note: "Part of the revenue still to come",
              },
            ]}
          />
          <p className="font-body text-xs text-gray-600">
            Revenue counts confirmed, processing, shipped and delivered orders. Pending, cancelled,
            refunded and rejected orders are listed but not added.
          </p>
          {data.orders.length > 0 && (
            <div className="space-y-2">
              <ul aria-label="Orders by status" className="flex flex-wrap gap-2">
                {counts(data.summary.ordersByStatus, statusLabel)}
              </ul>
              <ul aria-label="Orders by payment method" className="flex flex-wrap gap-2">
                {counts(data.summary.ordersByPaymentMethod, methodLabel)}
              </ul>
            </div>
          )}
          <ReportTable
            caption="Orders"
            columns={COLUMNS}
            rows={data.orders}
            rowKey={(o) => o.id}
            empty="No orders in this period."
          />
        </>
      )}
    </div>
  );
}
