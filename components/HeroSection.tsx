"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import HeroPen from "./HeroPen";

const HERO_BG = "https://res.cloudinary.com/dcfbribvg/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/hero-section-optimized.jpg";
const HERO_BG_TWO = "https://res.cloudinary.com/dcfbribvg/image/upload/v1784558436/ibd/products/gg6mr40kwhtxlgfrdj3k.jpg"

// Carousel slides data
const SLIDES = [
  {
    id: 1,
    type: "hero" as const,
  },
  {
    id: 2,
    type: "banner" as const,
    image: HERO_BG_TWO, // Use optimized Cloudinary image
    title: "",
    subtitle: "",
    ctaText: "Shop Now",
    ctaLink: "/products",
  },
  {
    id: 3,
    type: "banner" as const,
    image: HERO_BG, // Use optimized Cloudinary image
    title: "New Collection",
    subtitle: "Discover our latest arrivals",
    ctaText: "Explore Now",
    ctaLink: "/products?category=new-arrivals",
  },
  {
    id: 4,
    type: "banner" as const,
    image: HERO_BG, // Use optimized Cloudinary image
    title: "Bulk Orders",
    subtitle: "Special discounts for wholesale purchases",
    ctaText: "Contact Us",
    ctaLink: "/about",
  },
];

export default function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [direction, setDirection] = useState(0);

  // Auto-play carousel
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setDirection(1);
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isPaused]);

  const goToSlide = (index: number) => {
    setDirection(index > currentSlide ? 1 : -1);
    setCurrentSlide(index);
  };

  const goToPrevious = () => {
    setDirection(-1);
    setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const goToNext = () => {
    setDirection(1);
    setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
  };

  // Handle swipe/drag gestures
  const handleDragEnd = (event: any, info: any) => {
    const swipeThreshold = 50;

    if (info.offset.x > swipeThreshold) {
      goToPrevious();
    } else if (info.offset.x < -swipeThreshold) {
      goToNext();
    }
  };

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? '100%' : '-100%',
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction > 0 ? '-100%' : '100%',
      opacity: 0,
    }),
  };

  return (
    <section
      className="relative w-full min-h-120 flex items-center overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Slides */}
      <AnimatePresence initial={false} custom={direction} mode="wait">
        <motion.div
          key={currentSlide}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            x: { type: "spring", stiffness: 300, damping: 30 },
            opacity: { duration: 0.4 }
          }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={handleDragEnd}
          className="absolute inset-0 cursor-grab active:cursor-grabbing will-change-transform"
        >
          {SLIDES[currentSlide].type === "hero" ? (
            <HeroSlideOne />
          ) : (
            <BannerSlide slide={SLIDES[currentSlide]} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation Arrows - Hidden on mobile, visible on md and up */}
      <motion.button
        onClick={goToPrevious}
        whileHover={{ scale: 1.1, x: -2 }}
        whileTap={{ scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="absolute left-2 sm:left-4 md:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-white/90 hover:bg-white shadow-lg hidden md:flex items-center justify-center group will-change-transform"
        aria-label="Previous slide"
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-ibd-navy group-hover:text-ibd-dark transition-colors" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </motion.button>

      <motion.button
        onClick={goToNext}
        whileHover={{ scale: 1.1, x: 2 }}
        whileTap={{ scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="absolute right-2 sm:right-4 md:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-white/90 hover:bg-white shadow-lg hidden md:flex items-center justify-center group will-change-transform"
        aria-label="Next slide"
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-ibd-navy group-hover:text-ibd-dark transition-colors" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </motion.button>

      {/* Dot Indicators */}
      <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0">
        {SLIDES.map((_, index) => (
          <motion.button
            key={index}
            onClick={() => goToSlide(index)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="p-1.5 min-w-9 min-h-9 flex items-center justify-center will-change-transform"
            aria-label={`Go to slide ${index + 1}`}
          >
            <span className={`transition-all duration-500 ease-out rounded-full block ${
              index === currentSlide
                ? "w-6 sm:w-8 h-1.5 sm:h-2 bg-ibd-navy"
                : "w-1.5 sm:w-2 h-1.5 sm:h-2 bg-white/60 hover:bg-white/90"
            }`} />
          </motion.button>
        ))}
      </div>
    </section>
  );
}

// Original first slide (HeroSlideOne) - enhanced with smooth animations
function HeroSlideOne() {
  return (
    <div className="HeroSlideOne absolute inset-0">
      <div className="absolute inset-0 z-0">
        <Image
          src={HERO_BG}
          alt="Premium stationery and office supplies - Iqbal Book Depot"
          fill
          priority
          fetchPriority="high"
          loading="eager"
          quality={85}
          className="object-cover -scale-x-100 opacity-[0.72]"
          sizes="(max-width: 640px) 828px, (max-width: 1024px) 1200px, 1920px"
        />
        <div className="absolute inset-0 bg-linear-to-r from-white/20 to-ibd-dark/40" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-300 mx-auto px-6 py-16 w-full h-full flex items-center justify-between gap-10">
        {/* Text Card */}
        <motion.div
          initial={{ opacity: 0, y: 30, rotate: 0 }}
          animate={{ opacity: 1, y: 0, rotate: -1.5 }}
          transition={{
            duration: 0.8,
            delay: 0.2,
            ease: [0.25, 0.46, 0.45, 0.94]
          }}
          className="bg-[rgba(245,245,240,0.92)] rounded-lg p-10 max-w-105 shrink-0 will-change-transform"
          style={{
            boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
          }}
        >
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="font-jacques text-xs tracking-[3px] text-ibd-navy mb-3 uppercase"
          >
            New Arrivals 2026
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="font-italianno text-ibd-dark mb-7 font-normal leading-[1.3]"
            style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}
          >
            Handmade Notebooks &amp; Every Tool You Need to Bring Ideas to Life.
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="flex gap-3 mt-6 flex-wrap"
          >
            <Link href="#featured" className="btn-primary">
              Shop Now
            </Link>
            <Link href="#categories" className="btn-secondary">
              Browse Categories
            </Link>
          </motion.div>
          {/* Floating Pen — hidden on mobile */}
          <HeroPen />
        </motion.div>
      </div>
    </div>
  );
}

// Banner slide component - enhanced with staggered animations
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
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.2,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
            className="font-jacquesShadow text-white uppercase tracking-wider mb-3 sm:mb-4"
            style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}
          >
            {slide.title}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.35,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
            className="font-jaldi text-white/90 mb-6 sm:mb-8"
            style={{ fontSize: "clamp(1rem, 2.5vw, 1.5rem)" }}
          >
            {slide.subtitle}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.5,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <Link
                href={slide.ctaLink}
                className="inline-block bg-white text-ibd-navy font-jaldi font-bold rounded-xl hover:bg-ibd-cream transition-colors duration-300 shadow-lg text-sm sm:text-base md:text-lg px-5 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4"
              >
                {slide.ctaText}
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
