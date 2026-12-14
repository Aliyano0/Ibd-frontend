"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { downloadReportCsv, type ReportCsvRequest } from "@/app/actions/admin";
import { downloadCsv } from "@/lib/downloadFile";
import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { SkeletonRegion, StatGridSkeleton, SkeletonCard } from "@/components/ui/skeleton";

export const REPORT_PAGE_SIZE = 25;
const cardCls = "rounded-2xl border border-gray-100 bg-white shadow-sm";

export function ReportTiles({
  tiles,
}: {
  tiles: Array<{ label: string; value: string; note?: string }>;
}) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className={`${cardCls} min-w-0 p-4 sm:p-5`}>
          <dt className="font-body text-xs font-bold uppercase tracking-widest text-gray-600">
            {tile.label}
          </dt>
          <dd className="mt-1 break-words font-heading text-xl text-ibd-navy sm:text-2xl">
            {tile.value}
          </dd>
          {tile.note && <dd className="mt-1 font-body text-xs text-gray-600">{tile.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function DownloadCsvButton({ request }: { request: ReportCsvRequest }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    const res = await answered(downloadReportCsv(request), LOAD_NO_ANSWER);
    setBusy(false);
    if (res.success && res.data) downloadCsv(res.data.filename, res.data.csv);
    else toast.error(res.message || "Could not make the file. Please try again.");
  };
  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-ibd-navy px-4 font-body text-sm font-bold text-ibd-navy transition-colors hover:bg-ibd-navy hover:text-white disabled:opacity-60"
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {busy ? "Preparing…" : "Download CSV"}
    </button>
  );
}

export interface ReportColumn<T> {
  header: string;
  cell: (row: T) => ReactNode;
  /** Numbers line up on the right */
  right?: boolean;
  /** The heading of the card on a phone */
  title?: boolean;
}

/** A table from tablet width up, cards on a phone; 25 rows a page, paged here because the whole list is loaded. */
export function ReportTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  empty,
}: {
  caption: string;
  columns: ReportColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty: string;
}) {
  const [wanted, setWanted] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / REPORT_PAGE_SIZE));
  const page = Math.min(wanted, pages); // a filter can leave fewer pages than the one being read
  const from = (page - 1) * REPORT_PAGE_SIZE;
  const shown = rows.slice(from, from + REPORT_PAGE_SIZE);

  if (rows.length === 0) {
    return <p className={`${cardCls} p-10 text-center font-body text-sm text-gray-600`}>{empty}</p>;
  }

  const title = columns.find((column) => column.title) ?? columns[0]!;
  return (
    <div className={`${cardCls} overflow-hidden`}>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full font-body text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-gray-100 bg-ibd-cream/60 text-xs uppercase tracking-wider text-gray-600">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className={`px-4 py-3 font-bold ${column.right ? "text-right" : "text-left"}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-ibd-dark">
            {shown.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={`px-4 py-3 align-middle ${column.right ? "whitespace-nowrap text-right" : ""}`}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label={caption} className="divide-y divide-gray-100 md:hidden">
        {shown.map((row) => (
          <li key={rowKey(row)} className="p-4">
            <div className="font-body text-sm font-bold text-ibd-dark">{title.cell(row)}</div>
            <dl className="mt-2 space-y-1.5">
              {columns
                .filter((column) => column !== title)
                .map((column) => (
                  <div key={column.header} className="flex justify-between gap-4 font-body text-sm">
                    <dt className="shrink-0 text-gray-600">{column.header}</dt>
                    <dd className="m-0 min-w-0 break-words text-right text-ibd-dark">
                      {column.cell(row)}
                    </dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3">
        <p aria-live="polite" className="font-body text-xs text-gray-600">
          {from + 1}–{from + shown.length} of {rows.length}
        </p>
        {pages > 1 && (
          <div className="flex gap-2">
            {(
              [
                ["Previous", page - 1],
                ["Next", page + 1],
              ] as const
            ).map(([text, target]) => (
              <button
                key={text}
                type="button"
                disabled={target < 1 || target > pages}
                onClick={() => setWanted(target)}
                className="min-h-11 rounded-xl bg-gray-100 px-4 font-body text-sm font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
              >
                {text}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ReportLoading({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label} className="space-y-4">
      <StatGridSkeleton />
      <SkeletonCard className="h-80 shadow-none" />
    </SkeletonRegion>
  );
}

export function ReportError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={`${cardCls} p-8 text-center`}>
      <p role="alert" className="font-body text-sm text-gray-700">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 min-h-11 rounded-xl bg-ibd-navy px-5 font-body text-sm font-bold text-white hover:bg-ibd-dark"
      >
        Try again
      </button>
    </div>
  );
}

export const karachiDate = (iso: string, withTime = false): string =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Karachi",
  });
