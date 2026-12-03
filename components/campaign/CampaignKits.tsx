"use client";

import Link from "next/link";
import KitCard from "@/components/kits/KitCard";
import { useNow } from "@/hooks/useNow";
import { campaignHasEnded } from "@/lib/campaigns";
import { liveKits } from "@/lib/kitDisplay";
import type { PublicKit } from "@/types/kits";
import type { PublicCampaign } from "@/types/deals";

/**
 * The campaign's kits (frontend spec 054 FE 5c): the same cards as `/kits`, above the sale products. The page can
 * be served from a cache, so the browser clock hides the whole section once the campaign has ended and drops a
 * single kit whose own end has passed. Nothing shows when no kit is left.
 */
export default function CampaignKits({
  campaign,
  kits,
}: {
  campaign: PublicCampaign;
  kits: PublicKit[];
}) {
  const now = useNow();
  if (campaignHasEnded(campaign, now)) return null;
  const shown = liveKits(kits, now);
  if (shown.length === 0) return null;

  return (
    <section
      aria-labelledby="campaign-kits-heading"
      className="mx-auto max-w-300 px-4 pt-10 sm:px-6"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="campaign-kits-heading" className="font-heading text-2xl text-ibd-dark">
            Ready-made {shown.length === 1 ? "kit" : "kits"}
          </h2>
          <p className="font-body text-sm text-ibd-dark/70">
            Everything in one pack, at one set price.
          </p>
        </div>
        <Link
          href="/kits"
          className="font-body inline-flex min-h-11 items-center text-sm font-semibold text-ibd-navy hover:underline"
        >
          All kits
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((kit) => (
          <KitCard key={kit.id} kit={kit} />
        ))}
      </div>
    </section>
  );
}
