"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { BRAND_NAME_MAX, BRAND_TYPE_LABELS, brandNameProblem } from "@/lib/brands";
import type { Brand, BrandType } from "@/types/api";

const FIELD =
  "min-h-11 rounded-xl border border-gray-200 bg-white px-3 font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20";
const ACTION = "min-h-11 rounded-xl px-3 font-body text-sm font-bold disabled:opacity-50";

interface BrandRowProps {
  brand: Brand;
  /** True while any change is being saved: nothing else can start */
  busy: boolean;
  /** Resolves to an error message to show under the field, or `null` when saved */
  onSave: (brand: Brand, changes: { name: string; type: BrandType }) => Promise<string | null>;
  onRemove: (brand: Brand) => void;
  onRestore: (brand: Brand) => void;
}

/** One brand in the admin list: drag to reorder, edit in place, remove or restore */
export function BrandRow({ brand, busy, onSave, onRemove, onRestore }: BrandRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: brand.id,
    disabled: busy,
  });
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(brand.name);
  const [type, setType] = useState<BrandType>(brand.type);
  const [error, setError] = useState<string | null>(null);

  const startEditing = () => {
    setName(brand.name);
    setType(brand.type);
    setError(null);
    setEditing(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = brandNameProblem(name) ?? (await onSave(brand, { name: name.trim(), type }));
    setError(problem);
    if (!problem) setEditing(false);
  };

  const products = `${brand.productCount} ${brand.productCount === 1 ? "product" : "products"}`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-start gap-2 border-b border-gray-100 bg-white p-3 last:border-b-0 ${
        isDragging ? "relative z-10 shadow-lg" : ""
      }`}
    >
      <button
        type="button"
        className="flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center text-gray-400 hover:text-gray-700 active:cursor-grabbing disabled:cursor-default disabled:opacity-40"
        {...attributes}
        {...listeners}
        disabled={busy}
        aria-label={`Reorder ${brand.name}`}
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      {editing ? (
        <form onSubmit={save} noValidate className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              maxLength={BRAND_NAME_MAX}
              aria-label={`New name for ${brand.name}`}
              aria-invalid={Boolean(error)}
              className={`${FIELD} w-full min-w-0 sm:w-auto sm:flex-1`}
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as BrandType)}
              aria-label={`Type of ${brand.name}`}
              className={FIELD}
            >
              <option value="BRAND">{BRAND_TYPE_LABELS.BRAND}</option>
              <option value="PUBLISHER">{BRAND_TYPE_LABELS.PUBLISHER}</option>
            </select>
            <button type="submit" disabled={busy} className={`${ACTION} bg-ibd-navy text-white`}>
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={`${ACTION} text-gray-600 hover:bg-gray-100`}
            >
              Cancel
            </button>
          </div>
          {error && (
            <p role="alert" className="font-body text-sm text-red-600">
              {error}
            </p>
          )}
        </form>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
          <div className="min-w-0 flex-1">
            <p
              className={`break-words font-body text-sm font-bold ${
                brand.isActive ? "text-ibd-dark" : "text-gray-400"
              }`}
            >
              {brand.name}
            </p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-body text-xs text-gray-500">
              <span>{BRAND_TYPE_LABELS[brand.type]}</span>
              <span aria-hidden="true">·</span>
              <span>{products}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-bold ${
                  brand.isActive ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"
                }`}
              >
                {brand.isActive ? "Visible" : "Hidden"}
              </span>
            </p>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={startEditing}
              disabled={busy}
              aria-label={`Edit ${brand.name}`}
              className={`${ACTION} text-ibd-navy hover:bg-ibd-navy/5`}
            >
              Edit
            </button>
            {brand.isActive ? (
              <button
                type="button"
                onClick={() => onRemove(brand)}
                disabled={busy}
                aria-label={`Remove ${brand.name}`}
                className={`${ACTION} text-red-600 hover:bg-red-50`}
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRestore(brand)}
                disabled={busy}
                aria-label={`Restore ${brand.name}`}
                className={`${ACTION} text-green-700 hover:bg-green-50`}
              >
                Restore
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
