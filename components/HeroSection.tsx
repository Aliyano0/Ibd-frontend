"use client";

import { useIsClient } from "@/hooks/useIsClient";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import HeroBrandSlide from "./hero/HeroBrandSlide";
import HeroPromoSlide from "./hero/HeroPromoSlide";
import { HERO_SLIDES } from "./hero/slides";

const AUTOPLAY_MS = 6000;
const SWIPE_PX = 50;

/**
 * Homepage hero carousel (spec 043 Phase 3).
 *
 * - Slides overlap in a cross-fade (no blank gap between them).
 * - Autoplay is a courtesy, never a trap: it is off for `prefers-reduced-motion`, pauses on hover,
 *   keyboard focus, when the hero is off-screen, and for good after any touch/swipe or the pause button.
 * - Accessible as a carousel: one persistent page <h1>, labelled slides, inactive slides are `inert`,
 *   and the live region is only "polite" while autoplay is stopped (WAI-ARIA carousel pattern).
 */
export default function HeroSection() {
  const slides = HERO_SLIDES.filter((s) => s.enabled);
  const count = slides.length;

  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Pressing Play is an explicit "keep going": it overrides the keyboard-focus pause until focus leaves.
  const [playOverride, setPlayOverride] = useState(false);
  const [inView, setInView] = useState(true);
  // Slides are mounted when current or next, so a slide's image loads just before it is shown.
  const [mounted, setMounted] = useState<Set<number>>(() => new Set([0]));

  // `useReducedMotion()` reads the visitor's setting during the *client's* first render but is `null`
  // on the server, so using it directly makes the server HTML (autoplay on, no pause button) differ
  // from the first client render for anyone who prefers reduced motion — a hydration mismatch.
  // Ignore it until after hydration; the setting then applies on the next render.
  const prefersReducedMotion = useReducedMotion();
  const hydrated = useIsClient();
  const reduceMotion = hydrated ? prefersReducedMotion : null;
  const sectionRef = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const canAutoplay = count > 1 && reduceMotion !== true;
  const autoplay = canAutoplay && !userPaused && !hovered && (!focused || playOverride) && inView;

  const goTo = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- adds slides after mount, so the server HTML loads only the first image
    setMounted((prev) => {
      const next = new Set(prev);
      next.add(index);
      next.add((index + 1) % count);
      return next.size === prev.size ? prev : next;
    });
  }, [index, count]);

  useEffect(() => {
    if (!autoplay) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [autoplay, count, index]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.3,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      setUserPaused(true); // a touch means the visitor is driving
      goTo(index + (dx < 0 ? 1 : -1));
    }
  };

  const onDark = slides[index]?.kind !== "brand";

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="relative w-full min-h-120 lg:min-h-140 xl:min-h-150 overflow-hidden bg-ibd-cream"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      // Only *keyboard* focus pauses autoplay. A mouse click on a control also focuses it, but that
      // must not freeze the slideshow (e.g. right after pressing Play).
      onFocus={(e) => setFocused((e.target as HTMLElement).matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
          setPlayOverride(false);
        }
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* The one page-level heading; slide headings are <h2>. */}
      <h1 className="sr-only">Iqbal Book Depot — stationery and office supplies in Karachi</h1>

      <div className="absolute inset-0" aria-live={autoplay ? "off" : "polite"}>
        {slides.map((slide, i) => {
          const active = i === index;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!active}
              inert={!active}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                active ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
              }`}
            >
              {mounted.has(i) &&
                (slide.kind === "brand" ? (
                  <HeroBrandSlide active={active} />
                ) : (
                  <HeroPromoSlide slide={slide} active={active} first={i === 0} />
                ))}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          {/* Previous / next — desktop only (touch users swipe) */}
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous slide"
            className="absolute left-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ibd-navy shadow-lg transition hover:scale-105 hover:bg-white md:flex lg:left-6"
          >
            <Chevron direction="left" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next slide"
            className="absolute right-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ibd-navy shadow-lg transition hover:scale-105 hover:bg-white md:flex lg:right-6"
          >
            <Chevron direction="right" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center sm:bottom-5">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => {
                  setUserPaused(true);
                  goTo(i);
                }}
                aria-label={`Go to slide ${i + 1} of ${count}`}
                aria-current={i === index ? "true" : undefined}
                className="flex min-h-9 min-w-9 items-center justify-center p-1.5"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-500 ease-out motion-reduce:transition-none ${
                    i === index
                      ? `w-7 ${onDark ? "bg-white" : "bg-ibd-navy"}`
                      : `w-2 ${onDark ? "bg-white/50" : "bg-white/70"}`
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Pause / play — only when autoplay can run at all */}
          {canAutoplay && (
            <button
              type="button"
              onClick={() => {
                setPlayOverride(userPaused); // resuming → ignore the focus pause; pausing → clear it
                setUserPaused((p) => !p);
              }}
              aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
              className="absolute bottom-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ibd-navy shadow-md transition hover:bg-white sm:bottom-4 sm:right-4"
            >
              {userPaused ? (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z" />
                </svg>
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              )}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={direction === "left" ? "M15.75 19.5L8.25 12l7.5-7.5" : "M8.25 4.5l7.5 7.5-7.5 7.5"}
      />
    </svg>
  );
}
