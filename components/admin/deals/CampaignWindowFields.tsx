"use client";

import { formatWindow, isoToPktInput } from "@/lib/deals";
import type { AdminCampaign } from "@/types/deals";
import { DealDateRange, Field, inputClass } from "./ui";

/**
 * Campaign choice and start/end dates, shared by the sale, quantity-deal, spend-and-save and kit forms (FE 4,
 * spec 058 F8). A sale on its own must end (`endRequiredAlone`); the other deal types may run with no end date.
 */
export function CampaignWindowFields({
  idPrefix,
  what,
  campaigns,
  campaignId,
  onCampaignChange,
  startsAt,
  endsAt,
  onStartsAt,
  onEndsAt,
  savedCampaignId,
  startRequired = true,
  endRequiredAlone = false,
  noCampaignHint,
}: {
  idPrefix: string;
  what: string;
  campaigns: AdminCampaign[];
  campaignId: string;
  onCampaignChange: (id: string) => void;
  startsAt: string;
  endsAt: string;
  onStartsAt: (value: string) => void;
  onEndsAt: (value: string) => void;
  /** The campaign the saved deal is already in (may be off, and stays selectable) */
  savedCampaignId?: string | null;
  /** A kit may have no start (it is then available as soon as it is on); the other deal types need one */
  startRequired?: boolean;
  /** Without a campaign the end date is required (a sale); with one it may be left empty */
  endRequiredAlone?: boolean;
  /** Replaces the hint shown under the campaign list when none is chosen */
  noCampaignHint?: string;
}) {
  const campaign = campaigns.find((c) => c.id === campaignId) ?? null;

  const choose = (id: string) => {
    onCampaignChange(id);
    const picked = campaigns.find((c) => c.id === id);
    // A deal in a campaign takes its dates unless the admin has already set them.
    if (picked && startRequired && !startsAt) onStartsAt(isoToPktInput(picked.startsAt));
    if (picked && !endsAt && picked.endsAt) onEndsAt(isoToPktInput(picked.endsAt));
  };

  return (
    <>
      <Field
        label="Campaign"
        htmlFor={`${idPrefix}-campaign`}
        hint={
          campaign
            ? `Must sit inside the campaign: ${formatWindow(campaign.startsAt, campaign.endsAt)}.`
            : (noCampaignHint ?? `Optional. Without one, the ${what} runs on its own.`)
        }
      >
        <select
          id={`${idPrefix}-campaign`}
          value={campaignId}
          onChange={(e) => choose(e.target.value)}
          className={inputClass}
        >
          <option value="">No campaign</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id} disabled={!c.isActive && c.id !== savedCampaignId}>
              {c.name}
              {c.isActive ? "" : " (off)"}
            </option>
          ))}
        </select>
      </Field>

      <DealDateRange
        idPrefix={idPrefix}
        startsAt={startsAt}
        endsAt={endsAt}
        onStartsAt={onStartsAt}
        onEndsAt={onEndsAt}
        startLabel={startRequired ? "Starts (Pakistan time) *" : "Starts (Pakistan time)"}
        startHint={
          startRequired
            ? undefined
            : campaign
              ? "Leave empty to start with the campaign."
              : "Leave empty to be on sale as soon as it is switched on."
        }
        endLabel={endRequiredAlone && !campaign ? "Ends (Pakistan time) *" : "Ends (Pakistan time)"}
        endHint={
          campaign
            ? "Leave empty to end with the campaign."
            : endRequiredAlone
              ? undefined
              : "Leave empty to run until you switch it off."
        }
      />
    </>
  );
}
