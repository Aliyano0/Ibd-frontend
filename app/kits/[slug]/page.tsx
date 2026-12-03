import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import KitDetailClient from "@/components/kits/KitDetailClient";
import KitSchema from "@/components/structured-data/KitSchema";
import { getKits } from "@/app/actions/kits";
import { SITE_URL, isCampaignSlug } from "@/lib/campaigns";
import { kitPath } from "@/lib/kitDisplay";
import type { PublicKit } from "@/types/kits";

/**
 * Kit page at `/kits/<slug>` (frontend spec 054 FE 5b). The kit is found by its address in the cached kit list (one
 * read shared by the navbar, `/kits` and every kit page), so an unknown address costs no backend call. Built on
 * first visit and cached; a kit write, an order moving stock, or the signed call when a kit starts or ends clears
 * the `catalog` tag. A kit that is off, not started, ended or archived is not in the list: a 404.
 */
export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

async function loadKit(slug: string): Promise<PublicKit> {
  if (!isCampaignSlug(slug)) notFound();
  const response = await getKits();
  // A timeout or a 5xx throws, so a cached 404 never hides a real kit (the last good page keeps being served).
  if (!response.success || !response.data) {
    throw new Error(`Kits could not be loaded (${response.error?.code ?? "unknown error"})`);
  }
  const kit = response.data.kits.find((candidate) => candidate.slug === slug);
  if (!kit) notFound();
  return kit;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const kit = await loadKit(slug);
    const description =
      kit.description?.trim().slice(0, 155) ||
      `${kit.name}: ${kit.parts.map((p) => p.productName).join(", ")} at one set price from Iqbal Book Depot.`;
    return {
      title: kit.name,
      description,
      alternates: { canonical: kitPath(kit.slug) },
      openGraph: {
        title: kit.name,
        description,
        type: "website",
        url: `${SITE_URL}${kitPath(kit.slug)}`,
        images: kit.images[0]
          ? [{ url: kit.images[0], alt: kit.name }]
          : [{ url: `${SITE_URL}/opengraph-image.png`, width: 1200, height: 630 }],
      },
      twitter: {
        card: "summary_large_image",
        title: kit.name,
        description,
        images: [kit.images[0] ?? `${SITE_URL}/opengraph-image.png`],
      },
    };
  } catch {
    return { title: "Kit not found" };
  }
}

export default async function KitPage({ params }: Props) {
  const { slug } = await params;
  const kit = await loadKit(slug);

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Kits", url: `${SITE_URL}/kits` },
          { name: kit.name, url: `${SITE_URL}${kitPath(kit.slug)}` },
        ]}
      />
      <KitSchema kit={kit} />
      <KitDetailClient kit={kit} />
    </>
  );
}
