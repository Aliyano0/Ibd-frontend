"use client";

import Image from "next/image";
import Link from "next/link";
import HeroPen from "@/components/HeroPen";

const HERO_BG =
  "https://res.cloudinary.com/dcfbribvg/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/hero-section-optimized.jpg";

/**
 * Slide 1 — the brand slide. The hero card keeps its original look and fonts
 * (Jacques Francois eyebrow/buttons, Italianno headline) per the owner; only the animation
 * stack was simplified to one calm entrance.
 */
export default function HeroBrandSlide({ active }: { active: boolean }) {
  return (
    <div className="HeroSlideOne absolute inset-0">
      <div className="absolute inset-0 z-0">
        <Image
          src={HERO_BG}
          alt="Premium stationery and office supplies - Iqbal Book Depot"
          fill
          loading="eager"
          fetchPriority="high"
          quality={85}
          className="object-cover -scale-x-100 opacity-[0.72]"
          sizes="(max-width: 640px) 828px, (max-width: 1024px) 1200px, 1920px"
        />
        <div className="absolute inset-0 bg-linear-to-r from-white/20 to-ibd-dark/40" />
      </div>

      <div className="relative z-10 max-w-300 mx-auto px-6 py-16 w-full h-full flex items-center justify-between gap-10">
        <div
          className={`relative bg-[rgba(245,245,240,0.92)] rounded-lg p-10 max-w-[min(100%,26.25rem)] shrink-0 rotate-[-1.5deg] shadow-[0_8px_32px_rgba(0,0,0,0.12)] transition duration-700 ease-out motion-reduce:transition-none ${
            active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <p className="font-hero-serif text-xs tracking-[3px] text-ibd-navy mb-3 uppercase">
            New Arrivals 2026
          </p>
          <h2
            className="font-hero-script text-ibd-dark mb-7 font-normal tracking-normal leading-[1.3]"
            style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}
          >
            Handmade Notebooks &amp; Every Tool You Need to Bring Ideas to Life.
          </h2>
          <div className="flex gap-3 mt-6 flex-wrap">
            <Link
              href="#featured"
              className="btn-primary font-hero-serif font-normal tracking-wide"
            >
              Shop Now
            </Link>
            <Link
              href="#categories"
              className="btn-secondary font-hero-serif font-normal tracking-wide"
            >
              Browse Categories
            </Link>
          </div>
          {/* Floating Pen — hidden on mobile */}
          <HeroPen />
        </div>
      </div>
    </div>
  );
}
