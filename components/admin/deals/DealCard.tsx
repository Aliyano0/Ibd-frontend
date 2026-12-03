"use client";

import type { ReactNode } from "react";
import type { DealStatus } from "@/lib/deals";
import { StatusBadge, Switch } from "./ui";

const rowButton =
  "min-h-11 rounded-lg px-3 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream";

/** One row of the quantity-deal and spend-and-save lists (frontend spec 054 FE 4); same look as the sale rows. */
export function DealCard({
  name,
  status,
  lines,
  isActive,
  busy,
  onSwitch,
  onEdit,
  onCopy,
  onArchive,
}: {
  name: string;
  status: DealStatus;
  /** Text lines under the name; the first is the main one */
  lines: ReactNode[];
  isActive: boolean;
  busy: boolean;
  onSwitch: (next: boolean) => void;
  onEdit: () => void;
  onCopy: () => void;
  onArchive: () => void;
}) {
  const archived = status === "archived";
  return (
    <li className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words font-body text-base font-bold text-ibd-dark">{name}</h2>
            <StatusBadge status={status} />
          </div>
          {lines.map((line, i) => (
            <p
              key={i}
              className={`break-words [overflow-wrap:anywhere] font-body ${
                i === 0 ? "mt-1 text-sm text-gray-700" : "mt-0.5 text-xs text-gray-500"
              }`}
            >
              {line}
            </p>
          ))}
        </div>
        {!archived && (
          <div className="flex items-center">
            <Switch
              checked={isActive}
              disabled={busy}
              label={`${isActive ? "Switch off" : "Switch on"} ${name}`}
              onChange={onSwitch}
            />
          </div>
        )}
      </div>
      {!archived && (
        <div className="mt-2 flex flex-wrap gap-1 border-t border-gray-100 pt-2">
          <button type="button" className={rowButton} onClick={onEdit}>
            Edit
          </button>
          <button type="button" className={rowButton} onClick={onCopy}>
            Copy
          </button>
          <button
            type="button"
            className={`${rowButton} !text-red-600 hover:!bg-red-50`}
            onClick={onArchive}
          >
            Archive
          </button>
        </div>
      )}
    </li>
  );
}
