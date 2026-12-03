"use client";

import { useMemo, useState } from "react";
import { createSpendDeal, previewSpendDeal, updateSpendDeal } from "@/app/actions/adminDeals";
import { isoToPktInput, pktInputToIso, validateSpendDealForm } from "@/lib/deals";
import type {
  AdminCampaign,
  AdminSpendDeal,
  SaleDiscountType,
  SpendDealInput,
  SpendDealPreview,
} from "@/types/deals";
import { CampaignWindowFields } from "./CampaignWindowFields";
import { FormActions } from "./FormActions";
import { SpendDealPreviewPanel } from "./SpendDealPreviewPanel";
import { ErrorNote, Field, inputClass } from "./ui";
import { useDealPreview } from "./useDealPreview";

/**
 * Create or edit a spend and save deal (frontend spec 054 FE 4): "spend Rs. X on full-price items, save Rs. Y
 * or Z%". Saved only after the API preview (the saving at 1x, 2x and 5x the minimum) has been looked at.
 */
export function SpendDealForm({
  deal,
  campaigns,
  onSaved,
  onCancel,
}: {
  deal: AdminSpendDeal | null;
  campaigns: AdminCampaign[];
  onSaved: (message: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(deal?.name ?? "");
  const [minimum, setMinimum] = useState(deal ? String(deal.minimum) : "");
  const [discountType, setDiscountType] = useState<SaleDiscountType>(
    deal?.discountType ?? "FIXED_AMOUNT",
  );
  const [value, setValue] = useState(deal ? String(deal.value) : "");
  const [maximum, setMaximum] = useState(deal?.maximum != null ? String(deal.maximum) : "");
  const [campaignId, setCampaignId] = useState(deal?.campaignId ?? "");
  const [startsAt, setStartsAt] = useState(isoToPktInput(deal?.startsAt));
  const [endsAt, setEndsAt] = useState(isoToPktInput(deal?.endsAt));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const campaign = campaigns.find((c) => c.id === campaignId) ?? null;
  const startsIso = pktInputToIso(startsAt);
  const endsIso = pktInputToIso(endsAt);
  const percentage = discountType === "PERCENTAGE";

  const payload: SpendDealInput = useMemo(
    () => ({
      name: name.trim(),
      minimum: Number(minimum),
      discountType,
      value: Number(value),
      // A maximum only exists on a percentage deal; switching to fixed drops it.
      maximum: percentage && maximum.trim() !== "" ? Number(maximum) : null,
      campaignId: campaignId || null,
      startsAt: startsIso ?? "",
      endsAt: endsIso,
    }),
    [name, minimum, discountType, value, maximum, percentage, campaignId, startsIso, endsIso],
  );

  const pricingKey = JSON.stringify([
    payload.minimum,
    payload.discountType,
    payload.value,
    payload.maximum,
    payload.campaignId,
    payload.startsAt,
    payload.endsAt,
  ]);
  const originalKey = deal
    ? JSON.stringify([
        deal.minimum,
        deal.discountType,
        deal.value,
        deal.maximum,
        deal.campaignId,
        deal.startsAt,
        deal.endsAt,
      ])
    : null;

  const gate = useDealPreview<{ preview: SpendDealPreview }>({
    pricingKey,
    originalKey,
    load: () => previewSpendDeal(payload),
    fallbackMessage: "Could not preview this deal.",
  });

  const problem = validateSpendDealForm({ ...payload, startsAt: startsIso }, campaign);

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
        ? await updateSpendDeal(deal.id, payload)
        : await createSpendDeal(payload);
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
      <Field label="Name *" htmlFor="sd-name">
        <input
          id="sd-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="e.g. Rs. 200 off over Rs. 3,000"
          className={inputClass}
        />
      </Field>

      <Field
        label="Minimum spend (Rs.) *"
        htmlFor="sd-min"
        hint="Counted on full-price items only: sale items, quantity-deal items and kits do not count."
      >
        <input
          id="sd-min"
          type="number"
          inputMode="decimal"
          min={1}
          step="any"
          value={minimum}
          onChange={(e) => setMinimum(e.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Saving type *" htmlFor="sd-type">
          <select
            id="sd-type"
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as SaleDiscountType)}
            className={inputClass}
          >
            <option value="FIXED_AMOUNT">Fixed amount off the order</option>
            <option value="PERCENTAGE">Percentage off full-price items</option>
          </select>
        </Field>
        <Field
          label={percentage ? "Percent off *" : "Rs. off *"}
          htmlFor="sd-value"
          hint={percentage ? "1 to 90. Rounded down to whole rupees." : undefined}
        >
          <input
            id="sd-value"
            type="number"
            inputMode="decimal"
            min={percentage ? 1 : 0}
            max={percentage ? 90 : undefined}
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      {percentage && (
        <Field
          label="Biggest saving (Rs.)"
          htmlFor="sd-max"
          hint="Optional cap on what one order can save. Leave empty for no cap."
        >
          <input
            id="sd-max"
            type="number"
            inputMode="decimal"
            min={1}
            step="any"
            value={maximum}
            onChange={(e) => setMaximum(e.target.value)}
            className={inputClass}
          />
        </Field>
      )}

      <CampaignWindowFields
        idPrefix="sd"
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

      {gate.preview && (
        <div>
          <SpendDealPreviewPanel preview={gate.preview.data.preview} ownDealId={deal?.id} />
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
        previewHint="Preview the deal first to see what it saves."
      />
    </form>
  );
}
