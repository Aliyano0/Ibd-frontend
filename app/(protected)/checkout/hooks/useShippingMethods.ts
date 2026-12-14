/**
 * Shipping methods hook
 * Loads and selects the delivery method. What delivery costs comes from the basket quote (spec 054 FE 4b; the
 * fallback rule is `deliveryCostFor` in lib/shipping.ts), because it depends on the goods after deals.
 */

import { thrownFields } from "@/lib/errors";
import { useState, useEffect, useMemo } from "react";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { logger } from "../utils/logger";
import { methodsForRegion, regionLabel, type DeliveryRegion } from "@/lib/deliveryRegions";
import { toast } from "sonner";
import type { ShippingMethod } from "@/types/api";

const RETRY_MS = 10_000;

/**
 * @param region The delivery address's region, or null until a province is chosen. While delivery is priced by region
 * (spec 060) only the methods offered there are returned, at that region's price and time.
 */
export function useShippingMethods(region: DeliveryRegion | null = null) {
  const [regionalDelivery, setRegionalDelivery] = useState(false);
  /** A first answer, good or bad, has come back */
  const [settled, setSettled] = useState(false);
  const [allMethods, setMethods] = useState<ShippingMethod[]>([]);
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
        setRegionalDelivery(response.data.regionalDelivery === true);

        // Auto-select first method if available (by region, the effect below picks one once a province is known)
        if (shippingMethods.length > 0 && !selectedId && !response.data.regionalDelivery) {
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
      setSettled(true);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    loadShippingMethods();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount; the loader reads the selection only to keep an earlier choice
  }, []);

  // An order cannot be placed without a delivery method, so a load that failed is tried again (spec 061)
  useEffect(() => {
    if (!error) return;
    const again = () => void loadShippingMethods();
    const timer = setTimeout(again, RETRY_MS);
    window.addEventListener("online", again);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", again);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- each new failure schedules one retry; the loader is new on every render
  }, [error]);

  const methods = useMemo(
    () => (regionalDelivery ? methodsForRegion(allMethods, region) : allMethods),
    [allMethods, regionalDelivery, region],
  );

  // A method the region does not have is never the chosen one, not even until the effect below has run
  const selectedMethod = useMemo(
    () => methods.find((m) => m.id === selectedId) ?? (regionalDelivery ? methods[0] : undefined),
    [methods, selectedId, regionalDelivery],
  );

  // Say so when the province changed and took the chosen method away (Overnight is Karachi only)
  useEffect(() => {
    if (!regionalDelivery || !selectedMethod || selectedMethod.id === selectedId) return;
    const dropped = allMethods.find((m) => m.id === selectedId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keeps the choice on a method this region has
    setSelectedId(selectedMethod.id);
    if (dropped) {
      toast.info(
        `${dropped.name} is not available in ${regionLabel(region)}. We selected ${selectedMethod.name}.`,
        { id: "delivery-method-changed" },
      );
    }
  }, [regionalDelivery, selectedMethod, selectedId, allMethods, region]);

  return {
    methods,
    selectedMethod,
    selectedId: regionalDelivery ? (selectedMethod?.id ?? "") : selectedId,
    /** Delivery is priced by region */
    regionalDelivery,
    /** ...and no province is chosen yet, so there is nothing to show or charge */
    deliveryPending: regionalDelivery && region === null,
    settled,
    setSelectedId,
    loading,
    error,
    reload: loadShippingMethods,
  };
}
