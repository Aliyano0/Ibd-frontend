"use client";

import { useMemo, useState } from "react";
import {
  createQuantityDeal,
  previewQuantityDeal,
  updateQuantityDeal,
} from "@/app/actions/adminDeals";
import {
  MAX_TIERS,
  QUANTITY_SCOPE_LABELS,
  isoToPktInput,
  pktInputToIso,
  validateQuantityDealForm,
  type TierDraft,
} from "@/lib/deals";
import type {
  AdminCampaign,
  AdminQuantityDeal,
  QuantityDealInput,
  QuantityDealPreview,
  QuantityScope,
  QuantityTier,
  SaleDiscountType,
  SaleTargets,
} from "@/types/deals";
import { CampaignWindowFields } from "./CampaignWindowFields";
import { FormActions } from "./FormActions";
import { QuantityDealPreviewPanel } from "./QuantityDealPreviewPanel";
import { TargetsPicker } from "./TargetsPicker";
import { ErrorNote, Field, inputClass } from "./ui";
import { useDealPreview } from "./useDealPreview";

const cleanTargets = (t: SaleTargets): SaleTargets => {
  const out: SaleTargets = {};
  if (t.categories?.length) out.categories = t.categories;
  if (t.brands?.length) out.brands = t.brands;
  if (t.products?.length) out.products = t.products;
  return out;
};

const toDrafts = (tiers: QuantityTier[] | undefined): TierDraft[] =>
  tiers?.length
    ? tiers.map((t) => ({
        minQuantity: String(t.minQuantity),
        type: t.type,
        value: String(t.value),
      }))
    : [{ minQuantity: "3", type: "PERCENTAGE", value: "" }];

const toTiers = (rows: TierDraft[]): QuantityTier[] =>
  rows
    .map((r) => ({ minQuantity: Number(r.minQuantity), type: r.type, value: Number(r.value) }))
    .sort((a, b) => a.minQuantity - b.minQuantity);

/**
 * Create or edit a quantity deal (frontend spec 054 FE 4): tiers like "3 or more: 10% off", counted on one
 * product or across a group. Saved only after the API preview of the current values has been looked at.
 */
export function QuantityDealForm({
  deal,
  campaigns,
  onSaved,
  onCancel,
}: {
  deal: AdminQuantityDeal | null;
  /** Campaigns a deal may join: not archived */
  campaigns: AdminCampaign[];
  onSaved: (message: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(deal?.name ?? "");
  const [scope, setScope] = useState<QuantityScope>(deal?.scope ?? "SAME_PRODUCT");
  const [rows, setRows] = useState<TierDraft[]>(() => toDrafts(deal?.tiers));
  const [targets, setTargets] = useState<SaleTargets>(deal?.targets ?? {});
  const [campaignId, setCampaignId] = useState(deal?.campaignId ?? "");
  const [startsAt, setStartsAt] = useState(isoToPktInput(deal?.startsAt));
  const [endsAt, setEndsAt] = useState(isoToPktInput(deal?.endsAt));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const campaign = campaigns.find((c) => c.id === campaignId) ?? null;
  const startsIso = pktInputToIso(startsAt);
  const endsIso = pktInputToIso(endsAt);

  const payload: QuantityDealInput = useMemo(
    () => ({
      name: name.trim(),
      scope,
      targets: cleanTargets(targets),
      tiers: toTiers(rows),
      campaignId: campaignId || null,
      startsAt: startsIso ?? "",
      endsAt: endsIso,
    }),
    [name, scope, targets, rows, campaignId, startsIso, endsIso],
  );

  const pricingKey = JSON.stringify([
    payload.scope,
    payload.targets,
    payload.tiers,
    payload.campaignId,
    payload.startsAt,
    payload.endsAt,
  ]);
  const originalKey = deal
    ? JSON.stringify([
        deal.scope,
        cleanTargets(deal.targets),
        deal.tiers,
        deal.campaignId,
        deal.startsAt,
        deal.endsAt,
      ])
    : null;

  const gate = useDealPreview<{ preview: QuantityDealPreview }>({
    pricingKey,
    originalKey,
    load: () => previewQuantityDeal(payload),
    fallbackMessage: "Could not preview this deal.",
  });

  const problem = validateQuantityDealForm({ ...payload, startsAt: startsIso }, rows, campaign);

  const setRow = (index: number, patch: Partial<TierDraft>) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const runPreview = async () => {
    setError("");
    if (problem) return setError(problem);
    setError(await gate.run());
  };

  const save = async () => {
    setError("");
    if (problem) return setError(problem);
    setSaving(true);
    try {
      const answer = deal
        ? await updateQuantityDeal(deal.id, payload)
        : await createQuantityDeal(payload);
      if (answer.success) onSaved(deal ? "Deal updated." : "Deal created.");
      else setError(answer.message || "Could not save this deal.");
    } catch {
      setError("Could not save this deal. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (gate.needsPreview && !gate.isCurrent) void runPreview();
        else void save();
      }}
      className="space-y-5 p-4 sm:p-6"
    >
      <Field label="Name *" htmlFor="qd-name">
        <input
          id="qd-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="e.g. Buy 3 notebooks, save 10%"
          className={inputClass}
        />
      </Field>

      <Field
        label="What counts toward the minimum *"
        htmlFor="qd-scope"
        hint="Every unit the deal reaches counts, even one a sale already makes cheaper."
      >
        <select
          id="qd-scope"
          value={scope}
          onChange={(e) => setScope(e.target.value as QuantityScope)}
          className={inputClass}
        >
          {(Object.keys(QUANTITY_SCOPE_LABELS) as QuantityScope[]).map((s) => (
            <option key={s} value={s}>
              {QUANTITY_SCOPE_LABELS[s]}
            </option>
          ))}
        </select>
      </Field>

      <fieldset>
        <legend className="mb-2 font-body text-sm font-bold text-ibd-dark">Tiers *</legend>
        <ul className="space-y-3">
          {rows.map((row, i) => (
            <li
              key={i}
              className="grid grid-cols-2 gap-3 rounded-xl border border-gray-100 p-3 sm:grid-cols-[1fr_1.4fr_1fr_auto] sm:items-end"
            >
              <Field label="Buy at least" htmlFor={`qd-min-${i}`}>
                <input
                  id={`qd-min-${i}`}
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={1000}
                  step={1}
                  value={row.minQuantity}
                  onChange={(e) => setRow(i, { minQuantity: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Discount" htmlFor={`qd-type-${i}`}>
                <select
                  id={`qd-type-${i}`}
                  value={row.type}
                  onChange={(e) => setRow(i, { type: e.target.value as SaleDiscountType })}
                  className={inputClass}
                >
                  <option value="PERCENTAGE">Percent off</option>
                  <option value="FIXED_AMOUNT">Rs. off each</option>
                </select>
              </Field>
              <Field
                label={row.type === "PERCENTAGE" ? "Percent *" : "Rs. each *"}
                htmlFor={`qd-value-${i}`}
              >
                <input
                  id={`qd-value-${i}`}
                  type="number"
                  inputMode="decimal"
                  min={row.type === "PERCENTAGE" ? 1 : 0}
                  max={row.type === "PERCENTAGE" ? 90 : undefined}
                  step="any"
                  value={row.value}
                  onChange={(e) => setRow(i, { value: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <button
                type="button"
                onClick={() => setRows((prev) => prev.filter((_, n) => n !== i))}
                disabled={rows.length === 1}
                aria-label={`Remove tier ${i + 1}`}
                className="col-span-2 min-h-11 rounded-xl border border-gray-200 px-4 font-body text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-40 sm:col-span-1"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              setRows((prev) => [...prev, { minQuantity: "", type: "PERCENTAGE", value: "" }])
            }
            disabled={rows.length >= MAX_TIERS}
            className="min-h-11 rounded-xl border border-ibd-navy px-4 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream disabled:opacity-50"
          >
            + Add a tier
          </button>
          <p className="font-body text-xs text-gray-500">
            Up to {MAX_TIERS}. Prices come from the regular price and round down to whole rupees. A
            higher tier may not give a smaller discount of the same kind.
          </p>
        </div>
      </fieldset>

      <CampaignWindowFields
        idPrefix="qd"
        what="deal"
        campaigns={campaigns}
        campaignId={campaignId}
        onCampaignChange={setCampaignId}
        startsAt={startsAt}
        endsAt={endsAt}
        onStartsAt={setStartsAt}
        onEndsAt={setEndsAt}
        savedCampaignId={deal?.campaignId}
      />

      <div>
        <p className="mb-3 font-body text-sm font-bold text-ibd-dark">What does it apply to? *</p>
        <TargetsPicker value={targets} onChange={setTargets} />
      </div>

      {gate.preview && (
        <div>
          <QuantityDealPreviewPanel preview={gate.preview.data.preview} ownDealId={deal?.id} />
          {!gate.isCurrent && (
            <p role="status" className="mt-2 font-body text-xs text-amber-700">
              You changed the deal after this preview. Preview again before saving.
            </p>
          )}
        </div>
      )}

      <ErrorNote message={error} />

      <FormActions
        onCancel={onCancel}
        onPreview={() => void runPreview()}
        needsPreview={gate.needsPreview}
        previewIsCurrent={gate.isCurrent}
        hasPreview={gate.preview !== null}
        previewing={gate.previewing}
        saving={saving}
        saveLabel={deal ? "Save changes" : "Create deal"}
        previewHint="Preview the deal first to see the price at each tier."
      />
    </form>
  );
}
