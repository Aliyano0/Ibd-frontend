"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** `false` on the server and during hydration, `true` from then on. For what only the browser can render. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
