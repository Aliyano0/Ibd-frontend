"use client";

import { useState } from "react";
import CustomersTab from "@/components/admin/reports/CustomersTab";
import InventoryTab from "@/components/admin/reports/InventoryTab";
import SalesTab from "@/components/admin/reports/SalesTab";
import {
  REPORT_PERIODS,
  customDatesProblem,
  reportDates,
  type ReportDates,
  type ReportPeriodChoice,
} from "@/lib/reportPeriods";

export const dynamic = "force-dynamic";

const TABS = [
  { id: "sales", label: "Sales" },
  { id: "customers", label: "Customers" },
  { id: "inventory", label: "Inventory" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const chip = (active: boolean) =>
  `min-h-11 rounded-xl px-4 font-body text-sm font-bold transition-colors ${
    active ? "bg-ibd-navy text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
  }`;
const dateCls =
  "min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 font-body text-sm text-ibd-dark outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20";

/** Admin reports (spec 062): what sold and how it was paid, who buys, and what is in stock. Admins only. */
export default function AdminReportsPage() {
  const [tab, setTab] = useState<Tab>("sales");
  const [period, setPeriod] = useState<ReportPeriodChoice>("thisMonth");
  const [custom, setCustom] = useState<ReportDates>(() => reportDates("thisMonth"));
  const problem = period === "custom" ? customDatesProblem(custom) : null;
  const dates = period === "custom" ? custom : reportDates(period);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="font-heading text-2xl text-ibd-dark sm:text-3xl">Reports</h1>
        <p className="mt-1 font-body text-sm text-gray-600">Sales, customers and stock</p>
      </div>

      <div className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div role="group" aria-label="Report" className="flex flex-wrap gap-2">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={chip(tab === id)}
            >
              {label}
            </button>
          ))}
        </div>
        {tab !== "inventory" && (
          <div className="border-t border-gray-100 pt-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="report-period"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Period
                </label>
                <select
                  id="report-period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as ReportPeriodChoice)}
                  className={dateCls}
                >
                  {REPORT_PERIODS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              {period === "custom" &&
                (["startDate", "endDate"] as const).map((field) => (
                  <div key={field}>
                    <label
                      htmlFor={`report-${field}`}
                      className="mb-1 block font-body text-xs font-semibold text-gray-600"
                    >
                      {field === "startDate" ? "From" : "To"}
                    </label>
                    <input
                      id={`report-${field}`}
                      type="date"
                      value={custom[field]}
                      onChange={(e) => setCustom((prev) => ({ ...prev, [field]: e.target.value }))}
                      className={dateCls}
                    />
                  </div>
                ))}
            </div>
            {problem && (
              <p role="alert" className="mt-2 font-body text-sm text-red-700">
                {problem}
              </p>
            )}
          </div>
        )}
      </div>

      {tab === "inventory" ? (
        <InventoryTab />
      ) : problem ? null : tab === "sales" ? (
        <SalesTab dates={dates} />
      ) : (
        <CustomersTab dates={dates} />
      )}
    </div>
  );
}
