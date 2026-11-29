/**
 * Promo code validation hook
 * Handles promo code input, validation, and application
 */

import { useState, useCallback } from "react";
import { validatePromoCode } from "@/app/actions/promoCode";
import { useCartStore } from "@/store/useCartStore";
import { logger } from "../utils/logger";
import type { PromoCodeValidationResult } from "@/types/api";

export function usePromoCode() {
  const [input, setInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState("");
  const { promoValidation, setPromoValidation, clearPromoValidation } = useCartStore();

  const validate = useCallback(
    async (subtotal: number): Promise<boolean> => {
      const code = input.trim().toUpperCase();

      if (!code) {
        setError("Please enter a promo code");
        return false;
      }

      setIsValidating(true);
      setError("");

      try {
        logger.info("Validating promo code", { code });
        const response = await validatePromoCode({ code, subtotal });

        if (response.success && response.data?.valid) {
          setPromoValidation(response.data);
          setInput("");
          logger.info("Promo code applied successfully", {
            code: response.data.code,
            discount: response.data.discountAmount,
          });
          return true;
        } else {
          const errorMsg = response.data?.message || "Invalid promo code";
          setError(errorMsg);
          logger.warn("Promo code validation failed", { code, message: errorMsg });
          return false;
        }
      } catch (err: any) {
        const errorMsg = "Failed to validate promo code. Please try again.";
        setError(errorMsg);
        logger.error("Promo code validation error", { error: err.message });
        return false;
      } finally {
        setIsValidating(false);
      }
    },
    [input, setPromoValidation],
  );

  const remove = useCallback(() => {
    clearPromoValidation();
    setInput("");
    setError("");
    logger.info("Promo code removed");
  }, [clearPromoValidation]);

  const discount = promoValidation?.valid ? (promoValidation.discountAmount ?? 0) : 0;

  return {
    input,
    setInput,
    appliedPromo: promoValidation,
    discount,
    isValidating,
    error,
    validate,
    remove,
  };
}
