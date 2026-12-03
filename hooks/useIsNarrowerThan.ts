"use client";

import { useSyncExternalStore } from "react";

const onResize = (notify: () => void) => {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
};

/** Is the window narrower than `width` pixels? `false` on the server and during hydration; follows resizing. */
export function useIsNarrowerThan(width: number): boolean {
  return useSyncExternalStore(
    onResize,
    () => window.innerWidth < width,
    () => false,
  );
}
