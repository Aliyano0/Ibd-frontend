"use client";

import { formatWindow, isoToPktInput } from "@/lib/deals";
import type { AdminCampaign } from "@/types/deals";
import { Field, inputClass } from "./ui";

/**
 * Campaign choice and start/end dates, shared by the quantity-deal and spend-and-save forms (FE 4).
 * Unlike a sale, these two deal types may run with no end date.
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
            : `Optional. Without one, the ${what} runs on its own.`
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={startRequired ? "Starts (Pakistan time) *" : "Starts (Pakistan time)"}
          htmlFor={`${idPrefix}-starts`}
          {...(startRequired
            ? {}
            : {
                hint: campaign
                  ? "Leave empty to start with the campaign."
                  : "Leave empty to be on sale as soon as it is switched on.",
              })}
        >
          <input
            id={`${idPrefix}-starts`}
            type="datetime-local"
            value={startsAt}
            onChange={(e) => onStartsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field
          label="Ends (Pakistan time)"
          htmlFor={`${idPrefix}-ends`}
          hint={
            campaign
              ? "Leave empty to end with the campaign."
              : "Leave empty to run until you switch it off."
          }
        >
          <input
            id={`${idPrefix}-ends`}
            type="datetime-local"
            value={endsAt}
            onChange={(e) => onEndsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>
    </>
  );
}
