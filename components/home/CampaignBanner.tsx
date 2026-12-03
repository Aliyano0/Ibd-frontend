"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useNow } from "@/hooks/useNow";
import { saleEndsLabel } from "@/lib/saleDisplay";
import {
  DEFAULT_HERO_COLOR,
  campaignHasEnded,
  campaignHeading,
  campaignPath,
  readableTextOn,
  safeHexColor,
} from "@/lib/campaigns";
import type { PublicCampaign } from "@/types/deals";

/**
 * The homepage strip for the live campaign marked for it (frontend spec 054 FE 3). One fixed-height line, built
 * with the page, so nothing shifts when it loads. It disappears when the browser clock passes the end of a page that
 * was cached before it.
 */
export default function CampaignBanner({ campaign }: { campaign: PublicCampaign }) {
  const now = useNow();
  if (campaignHasEnded(campaign, now)) return null;

  const color = safeHexColor(campaign.heroColor) ?? DEFAULT_HERO_COLOR;
  const text = readableTextOn(color);
  const ends = saleEndsLabel(campaign.endsAt, now);

  return (
    <Link
      href={campaignPath(campaign.slug)}
      aria-label={`${campaign.bannerText?.trim() || campaignHeading(campaign)}. View the offer.`}
      className="font-body flex min-h-12 items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-sm font-semibold hover:opacity-95 sm:text-base"
      style={{ backgroundColor: color, color: text }}
    >
      <span>{campaign.bannerText?.trim() || campaignHeading(campaign)}</span>
      {ends && <span className="hidden font-normal opacity-90 sm:inline">· {ends}</span>}
      <span className="inline-flex items-center gap-1 underline underline-offset-4">
        Shop the offer <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
