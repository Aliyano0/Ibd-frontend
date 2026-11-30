/**
 * Order submission hook
 * Handles order placement, error handling, and success state
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { placeOrder } from "@/app/actions/orders";
import { validatePromoCode } from "@/app/actions/promoCode";
import { useCartStore } from "@/store/useCartStore";
import { normalizePhone } from "@/lib/validators/checkout";
import { logger } from "../utils/logger";
import type { CheckoutFormData, OrderSubmissionResult } from "../types";
import type { CreateOrderData } from "@/types/api";
import { useGiftWrapTotals } from "@/hooks/useGiftWrapTotals";
import { isLineWrapped } from "@/lib/giftWrap";
import { SESSION_ENDED_MESSAGE, signOutSessionEnded } from "@/lib/session-signout";
import {
  checkoutFingerprint,
  clearIdempotencyKey,
  getOrCreateIdempotencyKey,
} from "@/lib/checkout-idempotency";

/**
 * UI payment method → the value `POST /orders` validates (spec 041 §5.4).
 *
 * Explicit on purpose. The value used to be derived with
 * `formData.payment.method.toUpperCase()`, which mapped the UI's `'xpay'` to
 * `'XPAY'` — not a member of the backend enum
 * (`COD | BANK_TRANSFER | XPAY_ONLINE`, see `ibd-backend/src/validators/order.validator.ts`),
 * so every "Pay Online" checkout died with a generic `Validation failed` before the
 * payment panel could ever open. The `as 'COD' | 'BANK_TRANSFER' | 'XPAY_ONLINE'` cast
 * that sat on top of the expression is why `tsc` stayed quiet, so the two vocabularies
 * are kept in lockstep by annotation instead: adding a UI method without mapping it
 * here is a compile error, and a typo cannot be cast away.
 */
const API_PAYMENT_METHOD: Record<
  CheckoutFormData["payment"]["method"],
  CreateOrderData["paymentMethod"]
> = {
  cod: "COD",
  bank_transfer: "BANK_TRANSFER",
  xpay: "XPAY_ONLINE",
};

export function useOrderSubmission(csrfToken: string | null, csrfSignature: string | null) {
  const router = useRouter();
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const { items, subtotal, clearCart } = useCartStore();
  const { enabled: giftWrapEnabled, giftWrapTotal } = useGiftWrapTotals();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [displayNumber, setDisplayNumber] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitOrder = useCallback(
    async (
      formData: CheckoutFormData,
      shippingCost: number,
      discount: number,
      promoCode: string | null = null,
    ): Promise<OrderSubmissionResult> => {
      logger.info("Submitting order", { itemCount: items.length });

      setIsSubmitting(true);
      setError(null);

      // Honeypot check
      if (formData.guest.honeypot) {
        logger.warn("Honeypot triggered", { value: formData.guest.honeypot });
        setError("Unable to process order. Please try again.");
        setIsSubmitting(false);
        return { success: false };
      }

      // Embedded online payment (spec 041). The order is created first and the
      // customer pays on the same page, so "order placed" is NOT "done" for xpay —
      // that distinction drives both the cart rule below and `needsPayment`.
      const isXpay = formData.payment.method === "xpay";

      try {
        // Guest checkout requires CSRF token
        if (!isAuthenticated && !csrfToken) {
          logger.error("CSRF token missing for guest checkout");
          setError("Session token missing. Please refresh the page and try again.");
          setIsSubmitting(false);
          return {
            success: false,
            error: "CSRF token missing",
          };
        }

        // Re-validate promo code if provided (prevent expired/invalid codes)
        let freshDiscount = discount;
        if (promoCode) {
          logger.info("Re-validating promo code before order submission", { code: promoCode });

          const freshValidation = await validatePromoCode({
            code: promoCode,
            subtotal: subtotal(),
          });

          if (!freshValidation.success || !freshValidation.data?.valid) {
            const errorMsg =
              freshValidation.data?.message ||
              "Promo code is no longer valid. Please remove it and try again.";

            logger.warn("Promo code re-validation failed", {
              code: promoCode,
              message: errorMsg,
            });

            setError(errorMsg);
            setIsSubmitting(false);
            return {
              success: false,
              error: errorMsg,
            };
          }

          // Use fresh discount amount
          freshDiscount = freshValidation.data.discountAmount || 0;

          if (freshDiscount !== discount) {
            logger.info("Promo discount updated from fresh validation", {
              oldDiscount: discount,
              newDiscount: freshDiscount,
            });
          }
        }

        // Normalize phone numbers
        const normalizedShippingPhone = normalizePhone(formData.shipping.phone);
        const normalizedBillingPhone =
          formData.useSeparateBilling && formData.billing
            ? normalizePhone(formData.billing.phone)
            : normalizedShippingPhone;

        // Prepare order data
        const orderData: CreateOrderData = {
          shippingAddress: {
            fullName: formData.shipping.fullName,
            phoneNumber: normalizedShippingPhone,
            addressLine1: formData.shipping.address,
            addressLine2: "",
            city: formData.shipping.city,
            state: formData.shipping.province,
            postalCode: formData.shipping.postalCode,
            country: "Pakistan",
          },
          billingAddress:
            formData.useSeparateBilling && formData.billing
              ? {
                  fullName: formData.billing.fullName,
                  phoneNumber: normalizedBillingPhone,
                  addressLine1: formData.billing.address,
                  addressLine2: "",
                  city: formData.billing.city,
                  state: formData.billing.province,
                  postalCode: formData.billing.postalCode,
                  country: "Pakistan",
                }
              : {
                  fullName: formData.shipping.fullName,
                  phoneNumber: normalizedShippingPhone,
                  addressLine1: formData.shipping.address,
                  addressLine2: "",
                  city: formData.shipping.city,
                  state: formData.shipping.province,
                  postalCode: formData.shipping.postalCode,
                  country: "Pakistan",
                },
          paymentMethod: API_PAYMENT_METHOD[formData.payment.method],
          // Bank transfer requires the pre-uploaded receipt token + selected account
          ...(formData.payment.method === "bank_transfer" && {
            paymentAccountSelected: formData.payment.account ?? undefined,
            receiptToken: formData.receipt?.token,
          }),
          notes: "",
          sameAsShipping: !formData.useSeparateBilling,
          _honeypot: formData.guest.honeypot,

          // Promo code and validation (use fresh discount)
          promoCode: promoCode || undefined,
          shippingMethodId: formData.shippingMethodId,
          expectedTotal: subtotal() + shippingCost - freshDiscount + giftWrapTotal,

          // Guest-specific fields
          ...(!isAuthenticated && {
            guestEmail: formData.shipping.email,
            guestPhone: normalizedShippingPhone,
            guestFullName: formData.shipping.fullName,
            items: items.map((item) => ({
              productId: item.id,
              // The chosen size or colour: without it the order does not say which one was bought (spec 048 §8)
              ...(item.variantId ? { variantId: item.variantId } : {}),
              quantity: item.quantity,
              ...(isLineWrapped(item, giftWrapEnabled)
                ? { giftWrap: true, giftMessage: item.giftMessage || null }
                : {}),
            })),
            createAccount: formData.guest.createAccount,
            password: formData.guest.createAccount ? formData.guest.password : undefined,
          }),
        };

        // Use server action for both authenticated and guest checkout
        // Server actions automatically forward cookies and bypass CORS.
        //
        // Spec 050 §3: one idempotency key per distinct attempt. It is reused by
        // every retry of the same contents (including a page reload), and any edit
        // to the order produces a new key.
        const idempotencyKey = getOrCreateIdempotencyKey(checkoutFingerprint(orderData));

        const send = () =>
          placeOrder(
            orderData,
            !isAuthenticated ? csrfToken : undefined,
            !isAuthenticated ? csrfSignature : undefined,
            idempotencyKey,
          );

        let response = await send();

        // A still-running attempt is retried with the SAME key, so it can only
        // ever replay the one order. These short waits cover a slow double submit;
        // after them the message below says the order is being processed.
        for (const delayMs of [1200, 2400]) {
          if (response.success || response.error?.code !== "ORDER_IN_PROGRESS") break;
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          response = await send();
        }

        if (response.success && response.data) {
          logger.info("Order placed successfully", {
            orderNumber: response.data.orderNumber,
          });

          // The attempt is finished; the next checkout starts with a new key.
          clearIdempotencyKey();

          // For `xpay` this is deliberately NOT set (spec 041 §3.1). The order exists but
          // is unpaid, and `orderNumber` is what drives the success screen — setting it
          // here would congratulate the customer before they had paid. `CheckoutClient`
          // opens the payment panel instead and calls `markOrderComplete` once the
          // backend reports `PAID`.
          if (!isXpay) {
            setOrderNumber(response.data.orderNumber);
            setDisplayNumber(response.data.displayNumber ?? null);
          }

          // Cart-clearing rules are explicit (spec 041 §6.5):
          //
          //  - xpay → KEEP the local cart. "Order created but not paid" is a normal
          //    intermediate state here, and emptying the basket at that point makes
          //    recovery hostile: a declined card would force the customer to re-add
          //    everything before they could retry or switch to COD.
          //  - every other method keeps today's behaviour, because those orders are
          //    ones the customer is definitely going to pay.
          //
          // The cart is cleared later, by whoever observes PAID.
          if (!isXpay) {
            clearCart();
          }

          // Same reasoning for the persisted form: an embedded payment happens on
          // this page, so a refresh mid-payment must not discard the address the
          // customer already entered (§8.4).
          if (!isXpay && typeof window !== "undefined") {
            localStorage.removeItem("checkout-form");
          }

          return {
            success: true,
            orderNumber: response.data.orderNumber,
            ...(response.data.displayNumber && { displayNumber: response.data.displayNumber }),
            orderId: response.data.id,
            // The caller opens the payment panel instead of a success screen
            ...(isXpay && { needsPayment: true }),
          };
        } else {
          logger.error("Order placement failed", {
            message: response.message,
            code: response.error?.code,
          });

          // Spec 050 §1: a revoked session must not silently become a guest order.
          // Keep the cart, sign out once, and let the login page explain.
          if (response.error?.code === "TOKEN_REVOKED") {
            setError(SESSION_ENDED_MESSAGE);
            if (typeof window !== "undefined") {
              signOutSessionEnded(window.location.pathname);
            }
            return { success: false, error: SESSION_ENDED_MESSAGE };
          }

          const errorMsg = getErrorMessage(response.error?.code, response.message);
          setError(errorMsg);

          // Receipt token rejected (invalid/expired) — the customer must
          // re-upload. CheckoutClient uses this flag to send the customer back
          // to the payment step with receipt state cleared (shipping data intact).
          const isReceiptTokenError =
            response.error?.code === "RECEIPT_TOKEN_INVALID" ||
            /receipt token/i.test(response.message || "");

          return {
            success: false,
            error: errorMsg,
            ...(isReceiptTokenError && { receiptExpired: true }),
          };
        }
      } catch (err: any) {
        logger.error("Order submission error", { error: err.message });
        setError(err.message || "An unexpected error occurred. Please try again.");
        return { success: false };
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      items,
      subtotal,
      giftWrapEnabled,
      giftWrapTotal,
      isAuthenticated,
      csrfToken,
      csrfSignature,
      clearCart,
    ],
  );

  /**
   * Complete a placed order so `CheckoutClient` shows the success screen.
   *
   * Exposed because an embedded online payment must not do this at submission time: the
   * order exists long before it is paid, and only the caller that observes `PAID` knows
   * the success screen has become truthful (spec 041 §3.1, §6.5).
   */
  const markOrderComplete = useCallback(
    (placedOrderNumber: string, placedDisplayNumber?: string | null) => {
      setOrderNumber(placedOrderNumber);
      setDisplayNumber(placedDisplayNumber ?? null);
    },
    [],
  );

  return {
    submitOrder,
    isSubmitting,
    orderNumber,
    displayNumber,
    error,
    markOrderComplete,
  };
}

/**
 * Get user-friendly error message based on error code
 */
function getErrorMessage(errorCode?: string, defaultMessage?: string): string {
  switch (errorCode) {
    case "PRICE_MISMATCH":
      return "The order total has changed. This may be due to price updates or promo code changes. Please review your order and try again.";

    case "INSUFFICIENT_STOCK":
      return "One or more items in your cart are no longer available in the requested quantity. Please review your cart and try again.";

    case "CSRF_TOKEN_INVALID":
      return "Your session has expired. Please refresh the page and try again.";

    case "PROMO_CODE_EXPIRED":
      return "The promo code has expired. Please remove it and try again.";

    case "PROMO_CODE_USAGE_LIMIT":
      return "This promo code has reached its usage limit.";

    // Spec 050 §3 / backend 053 §5
    case "ORDER_IN_PROGRESS":
      return "Your order is still being processed. Please wait a moment and try again — do not place it again.";

    case "IDEMPOTENCY_MISMATCH":
      return "These order details changed since the first attempt. Please review your order and try again.";

    default:
      return defaultMessage || "Failed to place order. Please try again.";
  }
}
