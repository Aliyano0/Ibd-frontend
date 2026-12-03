import { Suspense } from "react";
import type { Metadata } from "next";
import HeroSection from "@/components/HeroSection";
import AuthErrorHandler from "@/components/AuthErrorHandler";
import QuickCategoryRow from "@/components/home/QuickCategoryRow";
import TrustBar from "@/components/home/TrustBar";
import PopularProducts from "@/components/home/PopularProducts";
import BulkAndSchoolBand from "@/components/home/BulkAndSchoolBand";
import SecurePayments from "@/components/home/SecurePayments";
import HeritageSection from "@/components/home/HeritageSection";
import Testimonials from "@/components/home/Testimonials";
import VisitStore from "@/components/home/VisitStore";
import {
  getCategoryTreeView,
  getFeaturedProducts,
  getLocallyManufactured,
  getNewArrivals,
} from "@/app/actions/products";
import CampaignBanner from "@/components/home/CampaignBanner";
import { getLiveCampaigns } from "@/app/actions/campaigns";
import { pickHomepageCampaign } from "@/lib/campaigns";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { getXpayAvailability } from "@/app/actions/payment";
import { onlineMethodsToShow } from "@/lib/securePayments";
import { features } from "@/lib/features";
import { getFreeDeliveryThreshold } from "@/lib/shipping";

// The homepage is generated once and refreshed in the background every hour (ISR, spec 047). Its
// catalogue data is cached separately for a day and cleared by admin edits, so an hourly refresh
// re-renders the page without calling the backend.
export const revalidate = 3600;
const XPAY_AVAILABILITY_SECONDS = 3600;
const PRODUCTS_PER_TAB = 8;

export const metadata: Metadata = {
  title: "Iqbal Book Depot - Premium Stationery & Office Supplies in Pakistan",
  description:
    "Shop premium stationery, office supplies, handmade notebooks, pens, art supplies, and school essentials in Pakistan. Trusted since 1975 with 51 years of quality. Delivering across Karachi from Landhi 6, with nationwide delivery coming soon.",
  openGraph: {
    title: "Iqbal Book Depot - Premium Stationery & Office Supplies in Pakistan",
    description:
      "Shop premium handmade notebooks, office supplies, and stationery in Pakistan. Quality products delivered across Karachi — nationwide delivery coming soon.",
    url: "https://iqbalbookdepot.com",
    images: [
      {
        url: "https://iqbalbookdepot.com/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Iqbal Book Depot - Premium Stationery Shop",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Iqbal Book Depot - Premium Stationery in Pakistan",
    description: "Shop premium handmade notebooks, office supplies, and stationery in Pakistan.",
    images: ["https://iqbalbookdepot.com/opengraph-image.png"],
  },
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  // Every loader returns `{ success: false }` instead of throwing, so one failing endpoint can
  // never take the whole page down — the product tabs even retry in the browser.
  const [categories, featured, newArrivals, locallyMade, shipping, xpay, liveCampaigns] =
    await Promise.all([
      getCategoryTreeView(),
      getFeaturedProducts(PRODUCTS_PER_TAB),
      getNewArrivals(PRODUCTS_PER_TAB),
      getLocallyManufactured(PRODUCTS_PER_TAB),
      getShippingMethods(),
      // Only asked for when the owner has the section switched on (NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS)
      features.securePayments
        ? getXpayAvailability(XPAY_AVAILABILITY_SECONDS)
        : Promise.resolve(null),
      // Spec 054 FE 3: empty while no campaign is live; a failure shows no banner, never an error
      getLiveCampaigns(),
    ]);

  const toList = (res: typeof featured) => ({
    items: res.success && res.data ? res.data : [],
    ok: res.success,
  });

  const campaign =
    liveCampaigns.success && liveCampaigns.data
      ? pickHomepageCampaign(liveCampaigns.data.campaigns)
      : null;

  return (
    <>
      <Suspense fallback={null}>
        <AuthErrorHandler />
      </Suspense>
      <div>
        {campaign && <CampaignBanner campaign={campaign} />}
        <HeroSection />
        <QuickCategoryRow
          categories={categories.success && categories.data ? categories.data.categories : []}
        />
        <TrustBar
          freeDeliveryThreshold={getFreeDeliveryThreshold(
            shipping.success ? shipping.data?.shippingMethods : null,
          )}
        />
        <PopularProducts
          initial={{
            featured: toList(featured),
            newArrivals: toList(newArrivals),
            locallyMade: toList(locallyMade),
          }}
        />
        <BulkAndSchoolBand />
        {/* Spec 047: shown only when NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS=true */}
        {features.securePayments && <SecurePayments methods={onlineMethodsToShow(xpay)} />}
        {/* Deals section: intentionally absent until expiring discounts ship (spec 043 §Page structure #7). */}
        <HeritageSection />
        <Testimonials />
        <VisitStore />
      </div>
    </>
  );
}
