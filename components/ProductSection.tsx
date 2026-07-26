"use client";
import ProductCarouselCard from "@/components/ProductCarouselCard";
import { motion, useMotionValue, useSpring, AnimatePresence } from "motion/react";
import { useEffect, useState, useRef, useCallback } from "react";
import type { Product } from "@/types/api";

interface ProductSectionProps {
  title: string;
  sectionId: string;
  fetchProducts: (limit: number) => Promise<{ success: boolean; data?: Product[] }>;
  backgroundColor?: "white" | "cream";
  emptyMessage?: string;
  limit?: number;
}

export default function ProductSection({
  title,
  sectionId,
  fetchProducts,
  backgroundColor = "white",
  emptyMessage = "No products available at the moment.",
  limit = 12,
}: ProductSectionProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const bgClass = backgroundColor === "white" ? "bg-white" : "bg-ibd-cream";
  const skeletonBgClass = backgroundColor === "white" ? "bg-ibd-cream" : "bg-white";

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetchProducts(limit);
        if (response.success && response.data) {
          setProducts(response.data);
        }
      } catch (error) {
        console.error(`Failed to fetch ${title.toLowerCase()}:`, error);
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [fetchProducts, limit, title]);

  // Debounced scroll position check for better performance
  const checkScrollPosition = useCallback(() => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      const maxScroll = scrollWidth - clientWidth;
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft < maxScroll - 5);
    }
  }, []);

  useEffect(() => {
    // Initial check after a short delay to ensure DOM is ready
    const timer = setTimeout(() => {
      checkScrollPosition();
    }, 100);

    const handleResize = () => checkScrollPosition();
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [products, checkScrollPosition]);

  // Smooth scroll with custom easing
  const scroll = useCallback((direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;

      // Get actual card width from first rendered card
      const firstCard = container.querySelector('div[class*="shrink-0"]') as HTMLElement;
      const cardWidth = firstCard ? firstCard.offsetWidth : 280;
      const gap = 16; // gap-4 = 16px

      // Scroll by approximately 1.5 cards for smooth navigation
      const scrollAmount = (cardWidth + gap) * 1.5;

      const targetScroll = direction === 'left'
        ? Math.max(0, container.scrollLeft - scrollAmount)
        : Math.min(container.scrollWidth - container.clientWidth, container.scrollLeft + scrollAmount);

      // Use native smooth scroll for better performance
      container.scrollTo({
        left: targetScroll,
        behavior: 'smooth'
      });

      // Update button states after a short delay
      setTimeout(() => {
        checkScrollPosition();
      }, 300);
    }
  }, [checkScrollPosition]);

  // Debounced scroll event handler
  const handleScroll = useCallback(() => {
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      checkScrollPosition();
    }, 50);
  }, [checkScrollPosition]);

  return (
    <section className={`${bgClass} py-16 overflow-hidden`} id={sectionId}>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{
          duration: 0.8,
          delay: 0.2,
          ease: [0.25, 0.46, 0.45, 0.94]
        }}
        className="max-w-300 mx-auto px-6"
      >
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.6,
            ease: [0.25, 0.46, 0.45, 0.94]
          }}
          className="text-center mb-10"
        >
          <h2 className="section-title">{title}</h2>
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.8,
              delay: 0.3,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
            className="title-underline"
          />
        </motion.div>

        {/* Carousel Container */}
        <div className="relative">
          {loading ? (
            // Loading skeleton
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: i * 0.1,
                    ease: [0.25, 0.46, 0.45, 0.94]
                  }}
                  className={`${skeletonBgClass} rounded-2xl overflow-hidden`}
                >
                  <div className="aspect-4/3 bg-gray-200 animate-pulse" />
                  <div className="p-2 md:p-4 space-y-2">
                    <div className="h-2 w-12 bg-gray-200 rounded animate-pulse" />
                    <div className="h-3 w-3/4 bg-gray-200 rounded animate-pulse" />
                    <div className="h-2 w-20 bg-gray-200 rounded animate-pulse" />
                  </div>
                </motion.div>
              ))}
            </motion.div>
          ) : products.length > 0 ? (
            <>
              {/* Left Arrow - Desktop only */}
              <AnimatePresence>
                {canScrollLeft && (
                  <motion.button
                    initial={{ opacity: 0, x: 20, scale: 0.8 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.8 }}
                    transition={{
                      duration: 0.4,
                      ease: [0.34, 1.56, 0.64, 1]
                    }}
                    whileHover={{
                      scale: 1.15,
                      x: -4,
                      transition: { duration: 0.2 }
                    }}
                    whileTap={{
                      scale: 0.95,
                      transition: { duration: 0.1 }
                    }}
                    onClick={() => scroll('left')}
                    className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-12 h-12 items-center justify-center bg-white rounded-full shadow-lg hover:shadow-2xl transition-shadow duration-300 group will-change-transform"
                    aria-label="Scroll left"
                  >
                    <motion.svg
                      className="w-6 h-6 text-ibd-navy"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      whileHover={{ x: -2 }}
                      transition={{ duration: 0.2 }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                    </motion.svg>
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Right Arrow - Desktop only */}
              <AnimatePresence>
                {canScrollRight && (
                  <motion.button
                    initial={{ opacity: 0, x: -20, scale: 0.8 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -20, scale: 0.8 }}
                    transition={{
                      duration: 0.4,
                      ease: [0.34, 1.56, 0.64, 1]
                    }}
                    whileHover={{
                      scale: 1.15,
                      x: 4,
                      transition: { duration: 0.2 }
                    }}
                    whileTap={{
                      scale: 0.95,
                      transition: { duration: 0.1 }
                    }}
                    onClick={() => scroll('right')}
                    className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-12 h-12 items-center justify-center bg-white rounded-full shadow-lg hover:shadow-2xl transition-shadow duration-300 group will-change-transform"
                    aria-label="Scroll right"
                  >
                    <motion.svg
                      className="w-6 h-6 text-ibd-navy"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      whileHover={{ x: 2 }}
                      transition={{ duration: 0.2 }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    </motion.svg>
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Scrollable Product Container */}
              <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory will-change-scroll pb-2"
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                  WebkitOverflowScrolling: 'touch',
                  scrollBehavior: 'smooth'
                }}
              >
                {products.map((product, index) => (
                  <div
                    key={product.id}
                    className="shrink-0 snap-start will-change-transform"
                  >
                    <ProductCarouselCard product={product} index={index} />
                  </div>
                ))}
              </div>

              {/* Mobile scroll indicator */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.5,
                  ease: [0.25, 0.46, 0.45, 0.94]
                }}
                className="lg:hidden flex justify-center items-center mt-4 gap-1.5"
              >
                <span className="font-jaldi text-xs text-gray-500">
                  Swipe to see more
                </span>
                <motion.svg
                  className="w-4 h-4 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  animate={{ x: [0, 4, 0] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </motion.svg>
              </motion.div>
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center py-12"
            >
              <p className="font-jaldi text-gray-500">{emptyMessage}</p>
            </motion.div>
          )}
        </div>

        {/* CTA */}
        {products.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.6,
              delay: 0.3,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
            className="text-center mt-10"
          >
            <a href="/products">
              <motion.button
                whileHover={{
                  scale: 1.05,
                  transition: { duration: 0.2 }
                }}
                whileTap={{
                  scale: 0.98,
                  transition: { duration: 0.1 }
                }}
                className="view-all-btn"
              >
                View All
              </motion.button>
            </a>
          </motion.div>
        )}
      </motion.div>

      {/* Hide scrollbar globally for this carousel */}
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .will-change-scroll {
          -webkit-overflow-scrolling: touch;
        }
      `}</style>
    </section>
  );
}
