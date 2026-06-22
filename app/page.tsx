import { Suspense } from "react";
import HeroSection from "@/components/HeroSection";
import FeaturedSection from "@/components/FeaturedSection";
import NewArrivals from "@/components/NewArrivals";
import CategorySection from "@/components/CategorySection";
import AuthErrorHandler from "@/components/AuthErrorHandler";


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