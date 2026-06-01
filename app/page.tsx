import HeroSection from "@/components/HeroSection";
import FeaturedSection from "@/components/FeaturedSection";
import NewArrivals from "@/components/NewArrivals";
import CategorySection from "@/components/CategorySection";

 
export default function HomePage() {
  return (
    <>
      <main>
        <HeroSection />
        <FeaturedSection />
        <NewArrivals />
        <CategorySection />
      </main>
    </>
  );
}