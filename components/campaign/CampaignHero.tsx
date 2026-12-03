import Image from "next/image";
import CampaignStatus from "@/components/campaign/CampaignStatus";
import { DEFAULT_HERO_COLOR, campaignHeading, readableTextOn, safeHexColor } from "@/lib/campaigns";
import type { PublicCampaign } from "@/types/deals";

/**
 * The top of a campaign page: hero picture (or the campaign's colour), heading, intro and the end date.
 * Text sits on a dark wash over a picture, or takes the better of black and white on a plain colour, so it
 * reads either way. Server-rendered: nothing jumps when the page loads.
 */
export default function CampaignHero({ campaign }: { campaign: PublicCampaign }) {
  const color = safeHexColor(campaign.heroColor) ?? DEFAULT_HERO_COLOR;
  const hasImage = Boolean(campaign.heroImage);
  const textColor = hasImage ? "#ffffff" : readableTextOn(color);

  return (
    <section
      aria-labelledby="campaign-heading"
      className="relative isolate overflow-hidden"
      style={{ backgroundColor: color, color: textColor }}
    >
      {hasImage && (
        <>
          <Image
            src={campaign.heroImage as string}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-r from-black/70 via-black/45 to-black/10"
          />
        </>
      )}
      <div className="mx-auto flex min-h-56 max-w-300 flex-col justify-center gap-4 px-6 py-12 sm:min-h-72 md:py-16">
        <CampaignStatus campaign={campaign} className="self-start" />
        <h1
          id="campaign-heading"
          className="font-heading max-w-3xl text-[2rem] leading-tight sm:text-5xl"
        >
          {campaignHeading(campaign)}
        </h1>
        {campaign.intro && (
          <p className="font-body max-w-2xl text-base leading-relaxed opacity-95 sm:text-lg">
            {campaign.intro}
          </p>
        )}
      </div>
    </section>
  );
}
