"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateAdminFeature } from "@/app/actions/adminFeatures";
import { updateShippingRates } from "@/app/actions/adminShipping";
import { regionLabel } from "@/lib/deliveryRegions";
import {
  RATE_REGIONS,
  rateProblem,
  toRateDrafts,
  toRates,
  type RateDraft,
} from "@/lib/regionRates";
import { formatRs } from "@/lib/shipping";
import type { ShippingMethod } from "@/types/api";

const NO_ANSWER = "No answer from the server. Check your connection and try again.";
const labelCls = "mb-1 block font-body text-xs font-semibold text-gray-600";
const inputCls =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-body text-sm text-ibd-dark outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 disabled:bg-gray-50";

/**
 * Delivery charges by region (spec 060 §3.3): the switch, then for each method one card per region. The cards can be
 * filled in while the switch is off; shoppers see them only once it is on.
 */
export default function RegionPrices({
  methods,
  enabled,
  missingRegions,
  onEditMethod,
  onChanged,
}: {
  methods: ShippingMethod[];
  enabled: boolean;
  missingRegions: string[];
  onEditMethod: (method: ShippingMethod) => void;
  onChanged: () => void;
}) {
  const [switching, setSwitching] = useState(false);
  const blocked = !enabled && missingRegions.length > 0;

  const toggle = async () => {
    if (switching || blocked) return;
    setSwitching(true);
    const res = await updateAdminFeature("regionalDelivery", { enabled: !enabled }).catch(
      () => null,
    );
    setSwitching(false);
    if (!res?.success) {
      toast.error(res ? res.message || "Could not change the setting." : NO_ANSWER);
      return;
    }
    toast.success(enabled ? "Prices by region are off" : "Prices by region are on");
    onChanged();
  };

  return (
    <section aria-labelledby="region-prices" className="space-y-5">
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="region-prices" className="font-heading text-xl text-ibd-dark">
              Delivery charges by region
            </h2>
            <p className="mt-1 font-body text-sm text-gray-600">
              {enabled
                ? "On: shoppers select a province at checkout and pay that region's charge."
                : "Off: every province pays the method's own charge. Fill in the regions below, then turn this on."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Delivery charges by region"
            onClick={toggle}
            disabled={switching || blocked}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy disabled:cursor-not-allowed disabled:opacity-50 ${enabled ? "bg-ibd-navy" : "bg-gray-300"}`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-5" : ""}`}
            />
          </button>
        </div>
        {missingRegions.length > 0 && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-amber-50 px-3 py-2 font-body text-sm text-amber-900"
          >
            No delivery method yet for:{" "}
            <strong>{missingRegions.map((code) => regionLabel(code) ?? code).join(", ")}</strong>.
            Every region needs one before this can be turned on.
          </p>
        )}
      </div>

      {methods.map((method) => (
        <MethodRegions
          // New saved figures start the cards again from what the server holds
          key={`${method.id}:${JSON.stringify(method.rates ?? [])}`}
          method={method}
          onEdit={() => onEditMethod(method)}
          onSaved={onChanged}
        />
      ))}
    </section>
  );
}

function MethodRegions({
  method,
  onEdit,
  onSaved,
}: {
  method: ShippingMethod;
  onEdit: () => void;
  onSaved: () => void;
}) {
  const [drafts, setDrafts] = useState<RateDraft[]>(() => toRateDrafts(method.rates));
  const [showProblems, setShowProblems] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(drafts) !== JSON.stringify(toRateDrafts(method.rates));

  const change = (region: string, patch: Partial<RateDraft>) =>
    setDrafts((all) => all.map((d) => (d.region === region ? { ...d, ...patch } : d)));

  const save = async () => {
    if (saving) return;
    if (drafts.some((draft) => rateProblem(draft) !== null)) {
      setShowProblems(true);
      toast.error("Please fix the regions marked below.");
      return;
    }
    setSaving(true);
    const res = await updateShippingRates(method.id, toRates(drafts)).catch(() => null);
    setSaving(false);
    if (!res?.success) {
      toast.error(res ? res.message || "Could not save the charges." : NO_ANSWER);
      return;
    }
    toast.success(`${method.name}: charges saved`);
    onSaved();
  };

  const own = method.freeShippingThreshold
    ? `${formatRs(method.conditionalCost ?? method.baseCost)}, free from ${formatRs(method.freeShippingThreshold)}`
    : method.baseCost === 0
      ? "Free"
      : formatRs(method.baseCost);

  return (
    <div
      data-testid={`regions-${method.code}`}
      className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
    >
      <h3 className="font-body text-lg font-bold text-ibd-dark">
        {method.name}
        {method.isActive === false && (
          <span className="ml-2 text-xs font-normal text-gray-500">(inactive)</span>
        )}
      </h3>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-ibd-cream/40 p-4">
          <p className="font-body text-sm font-bold text-ibd-dark">Karachi</p>
          {method.offeredInKarachi === false ? (
            <p className="mt-2 font-body text-sm text-gray-500">Not offered</p>
          ) : (
            <p className="mt-2 font-body text-sm text-gray-700">
              {own}
              <br />
              {method.duration}
            </p>
          )}
          <button
            type="button"
            onClick={onEdit}
            className="mt-2 min-h-9 font-body text-sm font-bold text-ibd-navy underline"
          >
            Edit in the method
          </button>
        </div>

        {!method.karachiOnly &&
          drafts.map((draft) => {
            const label = RATE_REGIONS.find((region) => region.code === draft.region)!.label;
            const id = (field: string) => `rate-${method.code}-${draft.region}-${field}`;
            const problem = showProblems ? rateProblem(draft) : null;
            return (
              <fieldset
                key={draft.region}
                data-testid={`rate-${draft.region}`}
                className={`min-w-0 rounded-xl border p-4 ${problem ? "border-red-300" : "border-gray-200"}`}
              >
                <legend className="sr-only">{label}</legend>
                <div className="flex items-center justify-between gap-3">
                  <p aria-hidden="true" className="font-body text-sm font-bold text-ibd-dark">
                    {label}
                  </p>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 font-body text-xs text-gray-600">
                    <input
                      type="checkbox"
                      checked={draft.offered}
                      onChange={(e) => change(draft.region, { offered: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-ibd-navy"
                    />
                    Offered
                  </label>
                </div>
                <div className="mt-2 space-y-3">
                  <div>
                    <label htmlFor={id("charge")} className={labelCls}>
                      Delivery charge (Rs.)
                    </label>
                    <input
                      id={id("charge")}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={draft.charge}
                      onChange={(e) => change(draft.region, { charge: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor={id("duration")} className={labelCls}>
                      Delivery time
                    </label>
                    <input
                      id={id("duration")}
                      value={draft.duration}
                      maxLength={100}
                      onChange={(e) => change(draft.region, { duration: e.target.value })}
                      placeholder="3-5 business days"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor={id("free")} className={labelCls}>
                      Free delivery from (Rs., optional)
                    </label>
                    <input
                      id={id("free")}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={draft.freeFrom}
                      onChange={(e) => change(draft.region, { freeFrom: e.target.value })}
                      className={inputCls}
                    />
                    <p className="mt-1 font-body text-[11px] text-gray-500">
                      Leave empty for no free delivery.
                    </p>
                  </div>
                </div>
                {problem && (
                  <p role="alert" className="mt-2 font-body text-xs text-red-600">
                    {problem}
                  </p>
                )}
              </fieldset>
            );
          })}
      </div>

      {method.karachiOnly ? (
        <p className="mt-4 font-body text-sm text-gray-600">
          This method is for Karachi only, so it has no charges for other regions.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={saving || !dirty}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving…" : `Save ${method.name} charges`}
          </button>
          {dirty && <span className="font-body text-xs text-amber-800">Not saved yet</span>}
        </div>
      )}
    </div>
  );
}
