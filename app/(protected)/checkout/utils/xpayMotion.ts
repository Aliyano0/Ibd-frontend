/**
 * Motion presets that honour `prefers-reduced-motion` (spec 041 §8.4 / FE-10).
 *
 * The spec's accessibility row asks the payment surfaces to *"honour
 * `prefers-reduced-motion` (skip transforms/fades)"*. The gateway adds motion of its
 * own — an entrance fade on the panel, a press-scale on Pay Now, and the same on the
 * failure view's controls — and none of it carries information, so a visitor who has
 * asked their system for less movement should simply not see it.
 *
 * Two things are deliberate here:
 *
 *  - **The rule lives in one place.** `framer-motion` (the `motion` package) offers
 *    `useReducedMotion()`; spreading these presets is how a component opts in, so a
 *    new animated surface cannot accidentally reintroduce movement by hand-rolling
 *    `initial`/`whileTap`.
 *  - **Reduced motion is not "no element".** The returned `enter()` still animates
 *    *to* the resting values; it only drops the initial offset, because
 *    `initial={false}` tells framer-motion to render at the target instead of
 *    travelling there. The panel therefore looks identical when the animation ends —
 *    it just arrives instantly, with nothing hidden or skipped.
 *
 * Scope note: this covers the XPay surfaces (the 041 deliverable). The checkout's
 * other animated components are untouched — retrofitting them is a broader
 * accessibility task, not part of this spec.
 */

"use client";

import { useReducedMotion } from "motion/react";

export interface XPayMotionPresets {
  /** True when the visitor asked for reduced motion */
  reduce: boolean;
  /** Entrance fade/slide for a container — instantly at rest when motion is reduced */
  enter: (offsetPx?: number) => {
    initial: false | { opacity: number; y: number };
    animate: { opacity: number; y: number };
  };
  /** Press feedback for a tappable control — omitted entirely when motion is reduced */
  tap: (scale?: number) => { whileTap?: { scale: number } };
}

export function useXPayMotion(): XPayMotionPresets {
  // `useReducedMotion` returns `null` until the media query can be read (and in
  // environments with no `matchMedia` at all), so motion is only skipped when the
  // preference is positively true.
  const reduce = useReducedMotion() === true;

  return {
    reduce,
    enter: (offsetPx = 8) =>
      reduce
        ? { initial: false, animate: { opacity: 1, y: 0 } }
        : { initial: { opacity: 0, y: offsetPx }, animate: { opacity: 1, y: 0 } },
    tap: (scale = 0.97) => (reduce ? {} : { whileTap: { scale } }),
  };
}
