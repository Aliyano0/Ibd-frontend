import type { PublicCampaign } from "@/types/deals";

/**
 * Campaign page rules (frontend spec 054 FE 3). Pure, so the route, the banner and the sitemap agree.
 */

/** The same shape the backend enforces on a slug, so an address that cannot be one never reaches the list check. */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isCampaignSlug(value: string): boolean {
  return value.length > 0 && value.length <= 80 && SLUG_PATTERN.test(value);
}

export function campaignPath(slug: string): string {
  return `/${slug}`;
}

export const SITE_URL = "https://iqbalbookdepot.com";

/** Has the campaign's end passed? Unknown time or no end: not ended. The end moment itself counts as ended. */
export function campaignHasEnded(
  campaign: Pick<PublicCampaign, "status" | "endsAt">,
  now: number | null,
): boolean {
  if (campaign.status === "ended") return true;
  if (!campaign.endsAt || now === null) return false;
  const end = new Date(campaign.endsAt).getTime();
  return !Number.isNaN(end) && now >= end;
}

/**
 * The one campaign the homepage banner shows: live, marked for the homepage, the one ending soonest (owner,
 * 2026-12-02). A campaign with no end sorts last; ties keep the API's order (end date, then name).
 */
export function pickHomepageCampaign(campaigns: PublicCampaign[]): PublicCampaign | null {
  const candidates = campaigns.filter((c) => c.showOnHomepage && c.status === "live");
  if (candidates.length === 0) return null;
  const endOf = (c: PublicCampaign) =>
    c.endsAt ? new Date(c.endsAt).getTime() : Number.POSITIVE_INFINITY;
  return candidates.reduce((best, c) => (endOf(c) < endOf(best) ? c : best));
}

/** "#rrggbb" only; anything else is not trusted as a colour (it came from a free text box). */
export function safeHexColor(value: string | null | undefined): string | null {
  return value && /^#[0-9a-f]{6}$/i.test(value.trim()) ? value.trim().toLowerCase() : null;
}

/** Black or white text, whichever reads better on a background colour (WCAG relative luminance). */
export function readableTextOn(hex: string): "#ffffff" | "#1a1a2e" {
  const channel = (offset: number) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.4 ? "#1a1a2e" : "#ffffff";
}

export const DEFAULT_HERO_COLOR = "#2d3473";

/** What the page says about itself: the campaign's own title, else its name. */
export function campaignHeading(c: Pick<PublicCampaign, "title" | "name">): string {
  return c.title?.trim() || c.name;
}

export function campaignMetaTitle(c: PublicCampaign): string {
  return c.seoTitle?.trim() || `${campaignHeading(c)} | Iqbal Book Depot`;
}

export function campaignMetaDescription(c: PublicCampaign): string {
  return (
    c.seoDescription?.trim() ||
    c.intro?.trim() ||
    `${campaignHeading(c)}: limited-time offers on stationery and school supplies at Iqbal Book Depot.`
  );
}
