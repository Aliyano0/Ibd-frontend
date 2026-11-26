"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * Scroll container for the header category bar (spec 043 H-08).
 *
 * The bar holds more categories than fit in 1200 px, so the last item used to be silently cut off.
 *  - every size: edge fades appear on whichever side still has hidden categories
 *  - desktop (xl+): round scroll buttons on the navy bar
 *  - mobile/tablet (< xl): a small swipe chevron until the visitor first scrolls
 * State is derived from the DOM (scroll position + observers), because the categories are fetched
 * client-side and arrive after the first render.
 */
export default function CategoryBarScroller({ children }: { children: React.ReactNode }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const reduceMotion = useReducedMotion();

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < max - 4);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    update();
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(el);
    // Categories load asynchronously: re-measure whenever the bar's content changes.
    const mutationObserver = new MutationObserver(update);
    mutationObserver.observe(el, { childList: true, subtree: true });
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [update]);

  const scrollByDirection = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * el.clientWidth * 0.6,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="relative max-w-300 mx-auto">
      <div
        ref={scrollerRef}
        onScroll={() => {
          update();
          setHasScrolled(true);
        }}
        className="px-6 py-2 flex items-center gap-8 overflow-x-auto overflow-y-visible category-scroll relative"
      >
        {children}
      </div>

      {/* Edge fades — decorative */}
      {canScrollLeft && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r from-ibd-navy to-transparent"
        />
      )}
      {canScrollRight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-linear-to-l from-ibd-navy to-transparent"
        />
      )}

      {/* Desktop scroll buttons */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByDirection(-1)}
          aria-label="Scroll categories left"
          className="hidden xl:flex absolute left-1 top-1/2 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Chevron direction="left" />
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByDirection(1)}
          aria-label="Scroll categories right"
          className="hidden xl:flex absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Chevron direction="right" />
        </button>
      )}

      {/* Touch hint (mobile + tablet) until the first scroll */}
      {canScrollRight && !hasScrolled && (
        <motion.span
          aria-hidden="true"
          className="xl:hidden pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-white/25 text-white"
          animate={reduceMotion ? undefined : { x: [0, 4, 0] }}
          transition={
            reduceMotion ? undefined : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
          }
        >
          <Chevron direction="right" small />
        </motion.span>
      )}
    </div>
  );
}

function Chevron({ direction, small = false }: { direction: "left" | "right"; small?: boolean }) {
  return (
    <svg
      className={small ? "h-3.5 w-3.5" : "h-4 w-4"}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={direction === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
      />
    </svg>
  );
}
