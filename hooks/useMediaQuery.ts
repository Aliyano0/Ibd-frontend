"use client";

import { useSyncExternalStore } from "react";

/**
 * Does the screen match a CSS media query right now? `false` on the server and during hydration, then the real
 * answer, and it follows resizing and rotating. Used to skip work for something that is hidden at this width.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => typeof window.matchMedia === "function" && window.matchMedia(query).matches,
    () => false,
  );
}
