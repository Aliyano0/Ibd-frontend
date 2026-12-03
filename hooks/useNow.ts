"use client";

import { useSyncExternalStore } from "react";

/**
 * The current time in the browser, shared by every component that asks, updated once a minute.
 *
 * It is `null` on the server and during hydration, so a cached page renders exactly the text it was cached with
 * and only then (after mount) checks the clock, for example to hide a sale that has ended since the page was
 * built. One timer serves all cards.
 */
let current: number | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (timer === undefined) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((notify) => notify());
    }, 60_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  };
};

export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
