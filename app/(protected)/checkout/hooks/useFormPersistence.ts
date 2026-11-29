/**
 * Form persistence hook using localStorage
 * Auto-saves form data and recovers on page refresh
 */

import { useState, useCallback, useEffect } from "react";
import { logger } from "../utils/logger";

export function useFormPersistence<T>(key: string) {
  const [savedData, setSavedData] = useState<T | null>(() => {
    if (typeof window === "undefined") return null;

    try {
      const item = localStorage.getItem(key);
      if (item) {
        logger.debug("Loaded saved form data from localStorage", { key });
        return JSON.parse(item);
      }
      return null;
    } catch (error) {
      logger.error("Failed to load saved form data", { key, error });
      return null;
    }
  });

  const save = useCallback(
    (data: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(data));
        setSavedData(data);
        logger.debug("Saved form data to localStorage", { key });
      } catch (error) {
        logger.error("Failed to save form data", { key, error });
      }
    },
    [key],
  );

  const clear = useCallback(() => {
    try {
      localStorage.removeItem(key);
      setSavedData(null);
      logger.debug("Cleared form data from localStorage", { key });
    } catch (error) {
      logger.error("Failed to clear form data", { key, error });
    }
  }, [key]);

  return { savedData, save, clear };
}
