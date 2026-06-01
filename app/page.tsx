import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import FeaturedSection from "@/components/FeaturedSection";
import NewArrivals from "@/components/NewArrivals";
import CategorySection from "@/components/CategorySection";
import Footer from "@/components/Footer";
 
export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <HeroSection />
        <FeaturedSection />
        <NewArrivals />
        <CategorySection />
      </main>
      <Footer />
    </>
  );
}