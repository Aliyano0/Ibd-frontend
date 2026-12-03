import type { MetadataRoute } from "next";
import { getProducts, getCategories } from "@/app/actions/products";
import { getCampaignSlugs } from "@/app/actions/campaigns";
import { getKits } from "@/app/actions/kits";
import { kitPath } from "@/lib/kitDisplay";
import { campaignPath } from "@/lib/campaigns";
import { features } from "@/lib/features";
import { categoryPath } from "@/lib/collections";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://iqbalbookdepot.com";

  // Static pages - always return these
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/shipping-and-returns`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    // The quote form only exists once the owner enables it (spec 043); a 404 must not be listed.
    ...(features.quoteForm
      ? [
          {
            url: `${baseUrl}/bulk-order`,
            lastModified: new Date(),
            changeFrequency: "monthly" as const,
            priority: 0.6,
          },
        ]
      : []),
    {
      url: `${baseUrl}/terms-and-conditions`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  // Try to fetch dynamic pages, but don't fail if API is unavailable
  let productPages: MetadataRoute.Sitemap = [];
  let categoryPages: MetadataRoute.Sitemap = [];

  try {
    // Fetch all products with timeout (increased to 30s for reliability)
    const productsResponse = (await Promise.race([
      getProducts({ limit: 5000 }), // Increased from 1000 to support larger product catalogs
      new Promise(
        (_, reject) => setTimeout(() => reject(new Error("Products fetch timeout")), 30000), // Increased from 5s to 30s
      ),
    ])) as Awaited<ReturnType<typeof getProducts>>;

    const products =
      productsResponse.success && productsResponse.data ? productsResponse.data.products : [];

    // Product pages
    productPages = products
      .filter((product) => product.isActive)
      .map((product) => ({
        url: `${baseUrl}/product/${product.slug}`,
        lastModified: new Date(product.updatedAt || new Date()),
        changeFrequency: "weekly" as const,
        priority: 0.8,
        images: product.images?.[0]?.url ? [`${product.images[0].url}`] : [],
      }));
  } catch (error) {
    console.error("[Sitemap ERROR] Failed to fetch products:", error);
    // Continue with empty product pages - at least static pages will be in sitemap
  }

  try {
    // Fetch all categories with timeout (increased to 30s for reliability)
    const categoriesResponse = (await Promise.race([
      getCategories(),
      new Promise(
        (_, reject) => setTimeout(() => reject(new Error("Categories fetch timeout")), 30000), // Increased from 5s to 30s
      ),
    ])) as Awaited<ReturnType<typeof getCategories>>;

    const categories =
      categoriesResponse.success && categoriesResponse.data
        ? categoriesResponse.data.categories
        : [];

    // Category pages - normalize to lowercase to match canonical URLs
    categoryPages = categories
      .filter((category) => category.isActive)
      .map((category) => ({
        url: `${baseUrl}${categoryPath(category.name)}`,
        lastModified: new Date(),
        changeFrequency: "daily" as const,
        priority: 0.8,
      }));
  } catch (error) {
    console.error("[Sitemap ERROR] Failed to fetch categories:", error);
    // Continue with empty category pages - at least static pages will be in sitemap
  }

  // Live campaign pages (spec 054 FE 3). An ended one stays reachable but is not offered to search engines.
  let campaignPages: MetadataRoute.Sitemap = [];
  try {
    const campaigns = await getCampaignSlugs();
    campaignPages =
      campaigns.success && campaigns.data
        ? campaigns.data.campaigns
            .filter((entry) => entry.status === "live")
            .map((entry) => ({
              url: `${baseUrl}${campaignPath(entry.slug)}`,
              lastModified: new Date(),
              changeFrequency: "daily" as const,
              priority: 0.8,
            }))
        : [];
  } catch (error) {
    console.error("[Sitemap ERROR] Failed to fetch campaigns:", error);
  }

  // Kits (spec 054 FE 5c): the list and each live kit's page. The API lists nothing while the Kits switch is off,
  // so a 404 is never offered; with no live kit there is no `/kits` entry either (the page would say "none").
  let kitPages: MetadataRoute.Sitemap = [];
  try {
    const kits = await getKits();
    const live = kits.success && kits.data ? kits.data.kits : [];
    kitPages =
      live.length > 0
        ? [
            {
              url: `${baseUrl}/kits`,
              lastModified: new Date(),
              changeFrequency: "daily" as const,
              priority: 0.7,
            },
            ...live.map((kit) => ({
              url: `${baseUrl}${kitPath(kit.slug)}`,
              lastModified: new Date(),
              changeFrequency: "daily" as const,
              priority: 0.7,
              images: kit.images[0] ? [kit.images[0]] : [],
            })),
          ]
        : [];
  } catch (error) {
    console.error("[Sitemap ERROR] Failed to fetch kits:", error);
  }

  // Always return at least static pages
  return [...staticPages, ...productPages, ...categoryPages, ...campaignPages, ...kitPages];
}
