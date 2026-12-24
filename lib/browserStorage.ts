import type { StateStorage } from "zustand/middleware";

/**
 * `localStorage` for data that is nice to keep but must never break a page. Some browsers inside other apps have none
 * (`window.localStorage` is `null`), strict privacy settings make reading it throw, and a full one refuses writes. The
 * shop then works as usual, but forgets the cart and the profile when the page is reloaded.
 */
const attempt = <T>(action: (storage: Storage) => T): T | null => {
  try {
    return action(window.localStorage);
  } catch {
    return null;
  }
};

const browserStorage: StateStorage = {
  getItem: (name) => attempt((storage) => storage.getItem(name)),
  setItem: (name, value) => {
    attempt((storage) => storage.setItem(name, value));
  },
  removeItem: (name) => {
    attempt((storage) => storage.removeItem(name));
  },
};

/** For a store's `createJSONStorage`. On the server it throws, which the store reads as "nothing is saved here" */
export function getBrowserStorage(): StateStorage {
  if (typeof window === "undefined") throw new Error("No browser storage on the server");
  return browserStorage;
}

export const removeSaved = (name: string): void => {
  attempt((storage) => storage.removeItem(name));
};
