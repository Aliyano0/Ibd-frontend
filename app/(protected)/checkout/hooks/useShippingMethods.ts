/**
 * Shipping methods hook
 * Loads and selects the delivery method. What delivery costs comes from the basket quote (spec 054 FE 4b; the
 * fallback rule is `deliveryCostFor` in lib/shipping.ts), because it depends on the goods after deals.
 */

import { thrownFields } from "@/lib/errors";
import { useState, useEffect, useMemo } from "react";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { logger } from "../utils/logger";
import type { ShippingMethod } from "@/types/api";

export function useShippingMethods() {
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    } catch (err) {
      const errorMsg = "An error occurred loading shipping methods";
      setError(errorMsg);
      logger.error("Shipping methods fetch error", { error: thrownFields(err).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    loadShippingMethods();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount; the loader reads the selection only to keep an earlier choice
  }, []);

  // Memoized selected method
  const selectedMethod = useMemo(
    () => methods.find((m) => m.id === selectedId),
    [methods, selectedId],
  );

  return {
    methods,
    selectedMethod,
    selectedId,
    setSelectedId,
    loading,
    error,
    reload: loadShippingMethods,
  };
}
