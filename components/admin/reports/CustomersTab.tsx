"use client";

import { useState } from "react";
import { generateCustomerReport } from "@/app/actions/admin";
import { useReport } from "@/hooks/useReport";
import type { ReportDates } from "@/lib/reportPeriods";
import { formatRs } from "@/lib/shipping";
import type { CustomerReport } from "@/types/api";
import {
  DownloadCsvButton,
  ReportError,
  ReportLoading,
  ReportTable,
  ReportTiles,
  karachiDate,
  type ReportColumn,
} from "./ReportParts";

const COLUMNS: ReportColumn<CustomerReport["customers"][number]>[] = [
  { header: "Name", title: true, cell: (c) => c.fullName },
  {
    header: "Contact",
    cell: (c) => (
      <>
        <span className="break-words">{c.email}</span>
        {c.phoneNumber && <span className="block text-xs text-gray-600">{c.phoneNumber}</span>}
      </>
    ),
  },
  { header: "Orders", right: true, cell: (c) => c.ordersInPeriod },
  { header: "All orders", right: true, cell: (c) => c.totalOrders },
  { header: "Spent", right: true, cell: (c) => <strong>{formatRs(c.totalSpent)}</strong> },
  { header: "Average", right: true, cell: (c) => formatRs(Math.round(c.averageOrderValue)) },
  { header: "Joined", cell: (c) => karachiDate(c.joinedAt) },
];

export default function CustomersTab({ dates }: { dates: ReportDates }) {
  const [onlyWithOrders, setOnlyWithOrders] = useState(true);
  const { data, error, retry } = useReport(`${dates.startDate}|${dates.endDate}`, () =>
    generateCustomerReport(dates),
  );
  const rows = (data?.customers ?? []).filter((c) => !onlyWithOrders || c.ordersInPeriod > 0);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-body text-sm text-ibd-dark">
          <input
            type="checkbox"
            checked={onlyWithOrders}
            onChange={(e) => setOnlyWithOrders(e.target.checked)}
            className="h-5 w-5 rounded border-gray-300 text-ibd-navy"
          />
          Only customers with orders in this period
        </label>
        <DownloadCsvButton request={{ type: "customers", ...dates, onlyWithOrders }} />
      </div>

      {error ? (
        <ReportError message={error} onRetry={retry} />
      ) : !data ? (
        <ReportLoading label="Loading the customer report" />
      ) : (
        <>
          <ReportTiles
            tiles={[
              {
                label: "Customers",
                value: String(data.summary.totalCustomers),
                note: `${data.summary.activeCustomers} active accounts`,
              },
              { label: "With orders", value: String(data.summary.customersWithOrders) },
              { label: "They spent", value: formatRs(data.summary.totalRevenue) },
              {
                label: "Guests spent",
                value: formatRs(data.summary.guestRevenue),
                note: `${data.summary.guestOrders} orders without an account`,
              },
            ]}
          />
          <p className="font-body text-xs text-gray-600">
            This list is customers with an account. Guest orders are in the Sales tab. Cancelled,
            pending, refunded and rejected orders are not counted.
          </p>
          <ReportTable
            caption="Customers"
            columns={COLUMNS}
            rows={rows}
            rowKey={(c) => c.id}
            empty={
              onlyWithOrders
                ? "No customer with an account ordered in this period."
                : "No customer accounts yet."
            }
          />
        </>
      )}
    </div>
  );
}
