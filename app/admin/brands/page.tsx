"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { BrandRow } from "@/components/admin/BrandRow";
import {
  createBrand,
  getAdminBrands,
  removeBrand,
  reorderBrands,
  updateBrand,
} from "@/app/actions/brands";
import { BRAND_NAME_MAX, BRAND_TYPE_LABELS, brandNameProblem } from "@/lib/brands";
import type { Brand, BrandType } from "@/types/api";

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<BrandType>("BRAND");
  const [addError, setAddError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Brand | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const load = useCallback(
    () =>
      getAdminBrands()
        .then((response) => {
          if (response.success && response.data) {
            setBrands(response.data.brands);
            setLoadError(null);
          } else {
            setLoadError(response.message || "Could not load the brands");
          }
        })
        .catch(() => setLoadError("Could not load the brands"))
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  /** Runs one change, then reloads so the list shows what was really saved */
  const change = async (
    request: () => Promise<{ success: boolean; message?: string }>,
    done: string,
  ): Promise<string | null> => {
    setBusy(true);
    try {
      const response = await request();
      if (!response.success) return response.message || "Could not save the change";
      toast.success(done);
      await load();
      return null;
    } catch {
      return "Could not save the change. Check your connection and try again.";
    } finally {
      setBusy(false);
    }
  };

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem =
      brandNameProblem(name) ??
      (await change(() => createBrand({ name: name.trim(), type }), "Added"));
    setAddError(problem);
    if (!problem) setName("");
  };

  const confirmRemove = async () => {
    if (!removing) return;
    const problem = await change(() => removeBrand(removing.id), `${removing.name} removed`);
    if (problem) toast.error(problem);
    setRemoving(null);
  };

  const restore = async (brand: Brand) => {
    const problem = await change(
      () => updateBrand(brand.id, { isActive: true }),
      `${brand.name} restored`,
    );
    if (problem) toast.error(problem);
  };

  const reorder = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id || busy) return;
    const from = brands.findIndex((brand) => brand.id === active.id);
    const to = brands.findIndex((brand) => brand.id === over.id);
    if (from < 0 || to < 0) return;
    const before = brands;
    const next = arrayMove(brands, from, to);
    setBrands(next); // show the new order at once; put the old one back if it is not saved
    const problem = await change(
      () => reorderBrands(next.map((brand, index) => ({ id: brand.id, displayOrder: index }))),
      "Order saved",
    );
    if (problem) {
      setBrands(before);
      toast.error(problem);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:rounded-2xl sm:p-6">
        <h1 className="font-heading text-xl text-ibd-dark sm:text-2xl">Brands and publishers</h1>
        <p className="mt-1 font-body text-sm text-gray-500">
          Shoppers see them in the shop&rsquo;s filters, in this order. Drag a row, or focus its
          handle and press Space, then the arrow keys.
        </p>

        <form onSubmit={add} noValidate className="mt-4 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setAddError(null);
              }}
              maxLength={BRAND_NAME_MAX}
              placeholder="Name, for example Dollar"
              aria-label="Name of the new brand or publisher"
              aria-invalid={Boolean(addError)}
              className="min-h-11 w-full min-w-0 rounded-xl border border-gray-200 px-3 font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 sm:flex-1"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as BrandType)}
              aria-label="Type of the new entry"
              className="min-h-11 rounded-xl border border-gray-200 bg-white px-3 font-body text-sm"
            >
              <option value="BRAND">{BRAND_TYPE_LABELS.BRAND}</option>
              <option value="PUBLISHER">{BRAND_TYPE_LABELS.PUBLISHER}</option>
            </select>
            <button
              type="submit"
              disabled={busy || loading}
              className="min-h-11 rounded-xl bg-ibd-navy px-5 font-body text-sm font-bold text-white hover:bg-ibd-dark disabled:opacity-50"
            >
              Add
            </button>
          </div>
          {addError && (
            <p role="alert" className="font-body text-sm text-red-600">
              {addError}
            </p>
          )}
        </form>
      </div>

      {loading ? (
        <AdminCardListSkeleton label="Loading brands" />
      ) : loadError ? (
        <div role="alert" className="rounded-2xl border border-red-100 bg-white p-8 text-center">
          <p className="font-body text-sm text-red-600">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void load();
            }}
            className="mt-3 min-h-11 px-4 font-body text-sm font-bold text-ibd-navy hover:underline"
          >
            Try again
          </button>
        </div>
      ) : brands.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center">
          <p className="font-body text-sm text-gray-500">
            No brands or publishers yet. Add the first one above.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm sm:rounded-2xl">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}>
            <SortableContext items={brands.map((b) => b.id)} strategy={verticalListSortingStrategy}>
              <ul>
                {brands.map((brand) => (
                  <BrandRow
                    key={brand.id}
                    brand={brand}
                    busy={busy}
                    onSave={(target, changes) =>
                      change(() => updateBrand(target.id, changes), "Saved")
                    }
                    onRemove={setRemoving}
                    onRestore={restore}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Remove ${removing?.name ?? ""}?`}
        message="Shoppers will no longer see it. Its products keep their link to it, so you can restore it here at any time."
        confirmLabel="Remove"
        tone="red"
        busy={busy}
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
