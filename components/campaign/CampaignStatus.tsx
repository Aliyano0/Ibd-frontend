"use client";

import { CalendarClock } from "lucide-react";
import { useNow } from "@/hooks/useNow";
import { saleEndsLabel } from "@/lib/saleDisplay";
import { campaignHasEnded } from "@/lib/campaigns";
import type { PublicCampaign } from "@/types/deals";

/**
 * "Ends 15 April" for a live campaign, "This offer has ended" once its end has passed. The page may come from a
 * cache, so the browser clock is checked after mount (same rule as the sale prices on the cards, FE 2).
 */
export default function CampaignStatus({
  campaign,
  className = "",
}: {
  campaign: Pick<PublicCampaign, "status" | "endsAt">;
  className?: string;
}) {
  const now = useNow();
  const ended = campaignHasEnded(campaign, now);
  const label = ended ? "This offer has ended" : saleEndsLabel(campaign.endsAt, now);
  if (!label) return null;
  return (
    <span
      className={`font-body inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur-sm ${className}`}
    >
      <CalendarClock className="h-4 w-4" aria-hidden="true" />
      {label}
    </span>
  );
}
