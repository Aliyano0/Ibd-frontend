"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import HeroPen from "./HeroPen";

const HERO_BG = "/homepage/hero-section-image.jpg";

// Carousel slides data
const SLIDES = [
  {
    id: 1,
    type: "hero" as const,
    // First slide uses the existing HeroSlideOne design
  },
  {
    id: 2,
    type: "banner" as const,
    image: "/homepage/hero-section-image.jpg", // Placeholder - replace with offer banner
    title: "Summer Sale 2026",
    subtitle: "Up to 50% off on selected items",
    ctaText: "Shop Sale",
    ctaLink: "/products",
  },
  {
    id: 3,
    type: "banner" as const,
    image: "/homepage/hero-section-image.jpg", // Placeholder - replace with offer banner
    title: "New Collection",
    subtitle: "Discover our latest arrivals",
    ctaText: "Explore Now",
    ctaLink: "/products?category=new-arrivals",
  },
  {
    id: 4,
    type: "banner" as const,
    image: "/homepage/hero-section-image.jpg", // Placeholder - replace with offer banner
    title: "Bulk Orders",
    subtitle: "Special discounts for wholesale purchases",
    ctaText: "Contact Us",
    ctaLink: "/about",
  },
];

export default function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [dragDirection, setDragDirection] = useState(0);

  // Auto-play carousel
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4000); // Change slide every 4 seconds

    return () => clearInterval(interval);
  }, [isPaused]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
  };

  // Handle swipe/drag gestures
  const handleDragEnd = (event: any, info: any) => {
    const swipeThreshold = 50; // Minimum drag distance to trigger slide change

    if (info.offset.x > swipeThreshold) {
      // Swiped right - go to previous
      goToPrevious();
    } else if (info.offset.x < -swipeThreshold) {
      // Swiped left - go to next
      goToNext();
    }
  };

  return (
    <section
      className="relative w-full min-h-105 flex items-center overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Slides */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={handleDragEnd}
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
        >
          {SLIDES[currentSlide].type === "hero" ? (
            <HeroSlideOne />
          ) : (
            <BannerSlide slide={SLIDES[currentSlide]} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation Arrows - Hidden on small screens */}
      <button
        onClick={goToPrevious}
        className="hidden md:flex absolute left-2 sm:left-4 md:left-6 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full bg-white/90 hover:bg-white shadow-lg items-center justify-center transition-all hover:scale-110 group"
        aria-label="Previous slide"
      >
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-ibd-navy group-hover:text-ibd-dark transition-colors" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>

      <button
        onClick={goToNext}
        className="hidden md:flex absolute right-2 sm:right-4 md:right-6 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full bg-white/90 hover:bg-white shadow-lg items-center justify-center transition-all hover:scale-110 group"
        aria-label="Next slide"
      >
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-ibd-navy group-hover:text-ibd-dark transition-colors" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>

      {/* Dot Indicators */}
      <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2">
        {SLIDES.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`transition-all duration-300 rounded-full ${
              index === currentSlide
                ? "w-6 sm:w-8 h-1.5 sm:h-2 bg-ibd-navy"
                : "w-1.5 sm:w-2 h-1.5 sm:h-2 bg-white/60 hover:bg-white/90"
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </section>
  );
}

// Original first slide (HeroSlideOne) - kept exactly as before
function HeroSlideOne() {
  return (
    <div className="HeroSlideOne absolute inset-0">
      <div className="absolute inset-0 z-0">
        <Image
          src={HERO_BG}
          alt="Stationery background"
          fill
          priority
          loading="eager"
          className="object-cover -scale-x-100 opacity-[0.72]"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-linear-to-r from-white/20 to-ibd-dark/40" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-300 mx-auto px-6 py-16 w-full h-full flex items-center justify-between gap-10">
        {/* Text Card */}
        <div
          className="bg-[rgba(245,245,240,0.92)] rounded-lg p-10 max-w-105 shrink-0"
          style={{
            transform: "rotate(-1.5deg)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
          }}
        >
          <p className="font-jacques text-[0.7rem] tracking-[3px] text-ibd-navy mb-3 uppercase">
            New Arrivals 2026
          </p>
          <h1
            className="font-italianno text-ibd-dark mb-7 font-normal leading-[1.3]"
            style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}
          >
            Handmade Notebooks &amp; Every Tool You Need to Bring Ideas to Life.
          </h1>
          <div className="flex gap-3 mt-6 flex-wrap">
            <Link href="#featured" className="btn-primary">
              Shop Now
            </Link>
            <Link href="#categories" className="btn-secondary">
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

// Banner slide component for offer banners
function BannerSlide({ slide }: { slide: typeof SLIDES[number] }) {
  if (slide.type !== "banner") return null;

  return (
    <div className="absolute inset-0">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src={slide.image}
          alt={slide.title}
          fill
          className="object-cover opacity-60"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-linear-to-r from-ibd-dark/60 to-ibd-navy/40" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-300 mx-auto px-4 sm:px-6 md:px-8 h-full flex items-center">
        <div className="max-w-full sm:max-w-120 md:max-w-150 pr-8 sm:pr-12 md:pr-0">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="font-jacquesShadow text-white uppercase tracking-wider mb-3 sm:mb-4"
            style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}
          >
            {slide.title}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="font-jaldi text-white/90 mb-6 sm:mb-8"
            style={{ fontSize: "clamp(1rem, 2.5vw, 1.5rem)" }}
          >
            {slide.subtitle}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Link
              href={slide.ctaLink}
              className="inline-block bg-white text-ibd-navy font-jaldi font-bold rounded-xl hover:bg-ibd-cream transition-colors shadow-lg text-sm sm:text-base md:text-lg px-5 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4"
            >
              {slide.ctaText}
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  );
}