"use client";

import { useMemo, useState } from "react";
import { createSale, previewSale, updateSale } from "@/app/actions/adminDeals";
import { formatWindow, isoToPktInput, pktInputToIso, validateSaleForm } from "@/lib/deals";
import type {
  AdminCampaign,
  AdminSale,
  SaleDiscountType,
  SaleInput,
  SalePreview,
  SaleTargets,
} from "@/types/deals";
import { SalePreviewPanel } from "./SalePreviewPanel";
import { TargetsPicker } from "./TargetsPicker";
import { ErrorNote, Field, inputClass } from "./ui";

const cleanTargets = (t: SaleTargets): SaleTargets => {
  const out: SaleTargets = {};
  if (t.categories?.length) out.categories = t.categories;
  if (t.brands?.length) out.brands = t.brands;
  if (t.products?.length) out.products = t.products;
  return out;
};

/**
 * Create or edit a timed sale (frontend spec 054 FE 1). A new sale, or one whose price rules changed, is
 * saved only after the API preview of the current values has been looked at.
 */
export function SaleForm({
  sale,
  campaigns,
  onSaved,
  onCancel,
}: {
  sale: AdminSale | null;
  /** Campaigns a sale may join: not archived */
  campaigns: AdminCampaign[];
  onSaved: (message: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(sale?.name ?? "");
  const [discountType, setDiscountType] = useState<SaleDiscountType>(
    sale?.discountType ?? "PERCENTAGE",
  );
  const [value, setValue] = useState(sale ? String(sale.value) : "");
  const [targets, setTargets] = useState<SaleTargets>(sale?.targets ?? {});
  const [campaignId, setCampaignId] = useState(sale?.campaignId ?? "");
  const [startsAt, setStartsAt] = useState(isoToPktInput(sale?.startsAt));
  const [endsAt, setEndsAt] = useState(isoToPktInput(sale?.endsAt));

  const [preview, setPreview] = useState<{ key: string; data: SalePreview } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const campaign = campaigns.find((c) => c.id === campaignId) ?? null;
  const startsIso = pktInputToIso(startsAt);
  const endsIso = pktInputToIso(endsAt);

  const payload: SaleInput = useMemo(
    () => ({
      name: name.trim(),
      discountType,
      value: Number(value),
      targets: cleanTargets(targets),
      campaignId: campaignId || null,
      startsAt: startsIso ?? "",
      endsAt: endsIso,
    }),
    [name, discountType, value, targets, campaignId, startsIso, endsIso],
  );

  // Everything that decides a price or when it applies. A change here needs a fresh preview.
  const pricingKey = JSON.stringify([
    payload.discountType,
    payload.value,
    payload.targets,
    payload.campaignId,
    payload.startsAt,
    payload.endsAt,
  ]);
  const originalKey = sale
    ? JSON.stringify([
        sale.discountType,
        sale.value,
        cleanTargets(sale.targets),
        sale.campaignId,
        sale.startsAt,
        sale.endsAt,
      ])
    : null;
  const needsPreview = originalKey === null || originalKey !== pricingKey;
  const previewIsCurrent = preview?.key === pricingKey;

  const problem = validateSaleForm({ ...payload, startsAt: startsIso }, campaign);

  const chooseCampaign = (id: string) => {
    setCampaignId(id);
    const picked = campaigns.find((c) => c.id === id);
    // A sale in a campaign takes its dates unless the admin has already set them.
    if (picked && !startsAt) setStartsAt(isoToPktInput(picked.startsAt));
    if (picked && !endsAt && picked.endsAt) setEndsAt(isoToPktInput(picked.endsAt));
  };

  const runPreview = async () => {
    setError("");
    if (problem) {
      setError(problem);
      return;
    }
    setPreviewing(true);
    try {
      const answer = await previewSale(payload);
      if (answer.success && answer.data) setPreview({ key: pricingKey, data: answer.data.preview });
      else setError(answer.message || "Could not preview this sale.");
    } catch {
      setError("Could not preview this sale. Try again.");
    } finally {
      setPreviewing(false);
    }
  };

  const save = async () => {
    setError("");
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      const answer = sale ? await updateSale(sale.id, payload) : await createSale(payload);
      if (answer.success) onSaved(sale ? "Sale updated." : "Sale created.");
      else setError(answer.message || "Could not save this sale.");
    } catch {
      setError("Could not save this sale. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (needsPreview && !previewIsCurrent) void runPreview();
        else void save();
      }}
      className="space-y-5 p-4 sm:p-6"
    >
      <Field label="Name *" htmlFor="sale-name">
        <input
          id="sale-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="e.g. Notebooks 20% off"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Discount type *" htmlFor="sale-type">
          <select
            id="sale-type"
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as SaleDiscountType)}
            className={inputClass}
          >
            <option value="PERCENTAGE">Percentage off</option>
            <option value="FIXED_AMOUNT">Fixed amount off (Rs. per unit)</option>
          </select>
        </Field>
        <Field
          label={discountType === "PERCENTAGE" ? "Percent off *" : "Rs. off each *"}
          htmlFor="sale-value"
          hint={
            discountType === "PERCENTAGE"
              ? "1 to 90. Prices round down to whole rupees."
              : "An item this would take to zero or below keeps its normal price."
          }
        >
          <input
            id="sale-value"
            type="number"
            inputMode="decimal"
            min={discountType === "PERCENTAGE" ? 1 : 0}
            max={discountType === "PERCENTAGE" ? 90 : undefined}
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="Campaign"
        htmlFor="sale-campaign"
        hint={
          campaign
            ? `Must sit inside the campaign: ${formatWindow(campaign.startsAt, campaign.endsAt)}.`
            : "Optional. Without one, the sale runs alone and needs its own end date."
        }
      >
        <select
          id="sale-campaign"
          value={campaignId}
          onChange={(e) => chooseCampaign(e.target.value)}
          className={inputClass}
        >
          <option value="">No campaign</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id} disabled={!c.isActive && c.id !== sale?.campaignId}>
              {c.name}
              {c.isActive ? "" : " (off)"}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts (Pakistan time) *" htmlFor="sale-starts">
          <input
            id="sale-starts"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field
          label={campaign ? "Ends (Pakistan time)" : "Ends (Pakistan time) *"}
          htmlFor="sale-ends"
          hint={campaign ? "Leave empty to end with the campaign." : undefined}
        >
          <input
            id="sale-ends"
            type="datetime-local"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <p className="mb-3 font-body text-sm font-bold text-ibd-dark">What does it apply to? *</p>
        <TargetsPicker value={targets} onChange={setTargets} />
      </div>

      {preview && (
        <div>
          <SalePreviewPanel preview={preview.data} ownSaleId={sale?.id} />
          {!previewIsCurrent && (
            <p role="status" className="mt-2 font-body text-xs text-amber-700">
              You changed the sale after this preview. Preview again before saving.
            </p>
          )}
        </div>
      )}

      <ErrorNote message={error} />

      <div className="sticky bottom-0 -mx-4 grid grid-cols-2 gap-2 border-t border-gray-100 bg-white px-4 py-3 sm:-mx-6 sm:flex sm:justify-end sm:px-6">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-xl border border-gray-200 px-5 font-body text-sm font-bold text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        {needsPreview && (
          <button
            type="button"
            onClick={() => void runPreview()}
            disabled={previewing || saving}
            className="min-h-11 rounded-xl border border-ibd-navy px-5 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream disabled:opacity-50"
          >
            {previewing ? "Checking…" : preview ? "Preview again" : "Preview"}
          </button>
        )}
        <button
          type="submit"
          disabled={saving || previewing || (needsPreview && !previewIsCurrent)}
          className="btn-primary order-first col-span-2 min-h-11 disabled:opacity-50 sm:order-last sm:col-span-1"
        >
          {saving ? "Saving…" : sale ? "Save changes" : "Create sale"}
        </button>
      </div>
      {needsPreview && !previewIsCurrent && (
        <p className="-mt-2 text-right font-body text-xs text-gray-500">
          Preview the sale first to see what it changes.
        </p>
      )}
    </form>
  );
}
