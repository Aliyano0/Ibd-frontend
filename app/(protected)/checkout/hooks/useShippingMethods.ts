/**
 * Shipping methods hook
 * Handles fetching, selecting, and managing shipping methods with dynamic cost calculation
 */

import { useState, useEffect, useMemo } from "react";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { logger } from "../utils/logger";
import type { ShippingMethod } from "@/types/api";

export function useShippingMethods(subtotal: number = 0) {
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadShippingMethods();
  }, []);

  const loadShippingMethods = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getShippingMethods();

      if (response.success && response.data) {
        const shippingMethods = response.data.shippingMethods;
        setMethods(shippingMethods);

        // Auto-select first method if available
        if (shippingMethods.length > 0 && !selectedId) {
          setSelectedId(shippingMethods[0].id);
          logger.info("Auto-selected first shipping method", {
            methodId: shippingMethods[0].id,
            methodName: shippingMethods[0].name,
          });
        }

        logger.info("Shipping methods loaded", {
          count: shippingMethods.length,
        });
      } else {
        const errorMsg = response.message || "Failed to load shipping methods";
        setError(errorMsg);
        logger.error("Failed to load shipping methods", {
          message: response.message,
        });
      }
    } catch (err: any) {
      const errorMsg = "An error occurred loading shipping methods";
      setError(errorMsg);
      logger.error("Shipping methods fetch error", { error: err.message });
    } finally {
      setLoading(false);
    }
  };

  // Memoized selected method
  const selectedMethod = useMemo(
    () => methods.find((m) => m.id === selectedId),
    [methods, selectedId],
  );

  // Calculate dynamic shipping cost based on subtotal and conditional pricing
  const shippingCost = useMemo(() => {
    if (!selectedMethod) return 0;

    const { baseCost, freeShippingThreshold, conditionalCost } = selectedMethod;

    // If free shipping threshold is set and order qualifies
    if (freeShippingThreshold && subtotal >= freeShippingThreshold) {
      return 0;
    }

    // If threshold is set but order doesn't qualify, use conditional cost (or fall back to base cost)
    if (freeShippingThreshold && subtotal < freeShippingThreshold) {
      return conditionalCost ?? baseCost;
    }

    // No threshold set, use base cost
    return baseCost;
  }, [selectedMethod, subtotal]);

  // Calculate free shipping progress
  const freeShippingProgress = useMemo(() => {
    if (!selectedMethod?.freeShippingThreshold) {
      return null;
    }

    const threshold = selectedMethod.freeShippingThreshold;
    const remaining = threshold - subtotal;
    const isEligible = subtotal >= threshold;
    const percentage = Math.min((subtotal / threshold) * 100, 100);

    return {
      threshold,
      remaining: Math.max(remaining, 0),
      isEligible,
      percentage,
    };
  }, [selectedMethod, subtotal]);

  return {
    methods,
    selectedMethod,
    selectedId,
    setSelectedId,
    shippingCost,
    freeShippingProgress,
    loading,
    error,
    reload: loadShippingMethods,
  };
}
