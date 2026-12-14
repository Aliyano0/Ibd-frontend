"use client";

import { useState } from "react";
import Link from "next/link";
import { generateInventoryReport } from "@/app/actions/admin";
import { useReport } from "@/hooks/useReport";
import { formatRs } from "@/lib/shipping";
import type { InventoryReport, StockStatus } from "@/types/api";
import {
  DownloadCsvButton,
  ReportError,
  ReportLoading,
  ReportTable,
  ReportTiles,
  type ReportColumn,
} from "./ReportParts";

const STOCK: Record<StockStatus, { label: string; cls: string }> = {
  IN_STOCK: { label: "In stock", cls: "text-ibd-sage" },
  LOW_STOCK: { label: "Running low", cls: "text-amber-800" },
  OUT_OF_STOCK: { label: "Out of stock", cls: "text-ibd-clay-dark" },
};

const COLUMNS: ReportColumn<InventoryReport["products"][number]>[] = [
  {
    header: "Product",
    title: true,
    cell: (p) => (
      <>
        <Link href={`/admin/products/${p.id}`} className="font-bold text-ibd-navy hover:underline">
          {p.name}
        </Link>
        <span className="block break-words text-xs font-normal text-gray-600">{p.sku}</span>
      </>
    ),
  },
  { header: "Category", cell: (p) => p.category },
  { header: "Price", right: true, cell: (p) => formatRs(p.price) },
  { header: "Stock", right: true, cell: (p) => p.stockQuantity },
  { header: "Value", right: true, cell: (p) => <strong>{formatRs(p.stockValue)}</strong> },
  {
    header: "Status",
    cell: (p) => (
      <span className={`whitespace-nowrap font-bold ${STOCK[p.status].cls}`}>
        {STOCK[p.status].label}
      </span>
    ),
  },
];

export default function InventoryTab() {
  const [status, setStatus] = useState<StockStatus | "">("");
  const { data, error, retry } = useReport("inventory", generateInventoryReport);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <select
          aria-label="Stock status"
          value={status}
          onChange={(e) => setStatus(e.target.value as StockStatus | "")}
          className="min-h-11 rounded-xl border border-gray-200 bg-white px-3 font-body text-sm text-ibd-dark outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 sm:w-60"
        >
          <option value="">Stock: any</option>
          {Object.entries(STOCK).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <DownloadCsvButton
          request={{ type: "inventory", ...(status ? { stockStatus: status } : {}) }}
        />
      </div>

      {error ? (
        <ReportError message={error} onRetry={retry} />
      ) : !data ? (
        <ReportLoading label="Loading the inventory report" />
      ) : (
        <>
          <ReportTiles
            tiles={[
              { label: "Products", value: String(data.summary.totalProducts), note: "On sale" },
              {
                label: "Stock value",
                value: formatRs(data.summary.totalStockValue),
                note: "At the normal selling price",
              },
              { label: "Running low", value: String(data.summary.lowStockProducts) },
              { label: "Out of stock", value: String(data.summary.outOfStockProducts) },
            ]}
          />
          <p className="font-body text-xs text-gray-600">
            Stock as it is now. Products taken off sale are left out.
          </p>
          <ReportTable
            caption="Products"
            columns={COLUMNS}
            rows={data.products.filter((p) => !status || p.status === status)}
            rowKey={(p) => p.id}
            empty="No products match."
          />
        </>
      )}
    </div>
  );
}
