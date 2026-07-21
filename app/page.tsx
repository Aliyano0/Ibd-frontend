import { Suspense } from "react";
import type { Metadata } from "next";
import HeroSection from "@/components/HeroSection";
import FeaturedSection from "@/components/FeaturedSection";
import NewArrivals from "@/components/NewArrivals";
import CategorySection from "@/components/CategorySection";
import AuthErrorHandler from "@/components/AuthErrorHandler";

export const metadata: Metadata = {
  title: "Iqbal Book Depot - Premium Stationery & Office Supplies in Pakistan",
  description: "Shop premium stationery, office supplies, handmade notebooks, pens, art supplies, and school essentials in Pakistan. Trusted since 1975 with 51 years of quality. Serving 12K+ happy customers with fast nationwide delivery from Landhi 6, Karachi.",
  openGraph: {
    title: "Iqbal Book Depot - Premium Stationery & Office Supplies in Pakistan",
    description: "Shop premium handmade notebooks, office supplies, and stationery in Pakistan. Quality products with fast nationwide delivery.",
    url: "https://iqbalbookdepot.com",
    images: [
      {
        url: "https://iqbalbookdepot.com/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Iqbal Book Depot - Premium Stationery Shop"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Iqbal Book Depot - Premium Stationery in Pakistan",
    description: "Shop premium handmade notebooks, office supplies, and stationery in Pakistan.",
    images: ["https://iqbalbookdepot.com/opengraph-image.png"]
  },
  alternates: {
    canonical: "/"
  }
};

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <AuthErrorHandler />
      </Suspense>
      <main>
        <HeroSection />
        <FeaturedSection />
        <NewArrivals />
        <CategorySection />
      </main>
    </>
  );
}