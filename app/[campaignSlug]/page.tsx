import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import CampaignHero from "@/components/campaign/CampaignHero";
import CampaignBody from "@/components/campaign/CampaignBody";
import CampaignKits from "@/components/campaign/CampaignKits";
import { getKits } from "@/app/actions/kits";
import { kitsForCampaign } from "@/lib/kitDisplay";
import { getCampaign, getCampaignProducts, getCampaignSlugs } from "@/app/actions/campaigns";
import {
  SITE_URL,
  campaignHeading,
  campaignMetaDescription,
  campaignMetaTitle,
  campaignPath,
  isCampaignSlug,
} from "@/lib/campaigns";
import type { ApiResponse } from "@/types/api";
import type { PublicCampaign } from "@/types/deals";

/**
 * Campaign page at `/<slug>` (frontend spec 054 FE 3).
 *
 * Existing pages always win over this route (Next matches fixed paths first). Any other address is checked against
 * the cached list of campaign slugs before anything else is asked for, so a stray or hostile URL costs no backend
 * call. A campaign that is not started, switched off or archived is a 404; an ended one stays up and says so, so next
 * year's campaign keeps its address.
 *
 * Like product pages (spec 047) it is built on first visit and cached; a campaign or sale write, or the signed call
 * when one starts or ends, clears the `catalog` tag it was built from. The hour is only a safety net.
 */
export const revalidate = 3600;

export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ campaignSlug: string }>;
}

const PERMANENT_ERRORS = new Set(["NOT_FOUND", "VALIDATION_ERROR"]);

/**
 * Not-found only when the backend says so. A timeout or a 5xx throws instead, so a cached 404 never hides a real
 * campaign (the last good page keeps being served).
 */
function orThrow<T>(response: ApiResponse<T>, what: string): T {
  if (response.success && response.data) return response.data;
  if (PERMANENT_ERRORS.has(response.error?.code ?? "")) notFound();
  throw new Error(`${what} could not be loaded (${response.error?.code ?? "unknown error"})`);
}

async function loadCampaign(slug: string): Promise<PublicCampaign> {
  if (!isCampaignSlug(slug)) notFound();
  const { campaigns } = orThrow(await getCampaignSlugs(), "Campaign list");
  if (!campaigns.some((entry) => entry.slug === slug)) notFound();
  return orThrow(await getCampaign(slug), "Campaign").campaign;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { campaignSlug } = await params;
  try {
    const campaign = await loadCampaign(campaignSlug);
    const title = campaignMetaTitle(campaign);
    const description = campaignMetaDescription(campaign);
    return {
      title,
      description,
      alternates: { canonical: campaignPath(campaign.slug) },
      // An ended offer is useful to a visitor who arrives by a saved link, but is thin content for a search engine.
      robots: campaign.status === "ended" ? { index: false, follow: true } : undefined,
      openGraph: {
        title,
        description,
        type: "website",
        url: `${SITE_URL}${campaignPath(campaign.slug)}`,
        images: campaign.heroImage
          ? [{ url: campaign.heroImage, alt: campaignHeading(campaign) }]
          : [{ url: `${SITE_URL}/opengraph-image.png`, width: 1200, height: 630 }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [campaign.heroImage ?? `${SITE_URL}/opengraph-image.png`],
      },
    };
  } catch {
    return { title: "Offer not found" };
  }
}

export default async function CampaignPage({ params }: Props) {
  const { campaignSlug } = await params;
  const campaign = await loadCampaign(campaignSlug);

  // Only a live campaign has products and kits; an ended one shows its notice.
  const live = campaign.status === "live";
  const [products, kitsResponse] = await Promise.all([
    live ? getCampaignProducts(campaign.slug, { limit: 24 }) : null,
    live ? getKits() : null,
  ]);
  // A failed kit read only leaves the kit section out: the sale products are the page. (A kit write, or a kit
  // starting or ending, clears the catalogue tag this page was built from.)
  const kits =
    kitsResponse?.success && kitsResponse.data
      ? kitsForCampaign(kitsResponse.data.kits, campaign.slug)
      : [];

  return (
    <div>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: campaignHeading(campaign), url: `${SITE_URL}${campaignPath(campaign.slug)}` },
        ]}
      />
      <CampaignHero campaign={campaign} />
      <CampaignKits campaign={campaign} kits={kits} />
      <CampaignBody
        hasKits={kits.length > 0}
        campaign={campaign}
        initialProducts={products?.success && products.data ? products.data.products : []}
        initialPagination={
          products?.success && products.data
            ? products.data.pagination
            : { total: 0, page: 1, limit: 24, totalPages: 0 }
        }
        loadFailed={Boolean(products && !products.success)}
      />
    </div>
  );
}
