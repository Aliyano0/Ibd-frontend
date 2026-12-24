/**
 * Refactored Checkout Client - Main Orchestrator
 * Manages checkout flow with modular components and custom hooks
 */

"use client";

import { useLinesNeedingOption } from "@/hooks/useLinesNeedingOption";
import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { AnimatePresence } from "motion/react";
import { useCartStore } from "@/store/useCartStore";
import { removeSaved } from "@/lib/browserStorage";
import { CHECKOUT_FORM_KEY } from "@/lib/savedCheckoutForm";
import { purgeLegacyCsrfSignature } from "@/lib/csrf";
import { getXpayConfig } from "@/app/actions/payment";
import { features } from "@/lib/features";
import type { XpayConfigResponse } from "@/types/api";
import { useCheckoutForm } from "./hooks/useCheckoutForm";
import { useShippingMethods } from "./hooks/useShippingMethods";
import { useOrderSubmission } from "./hooks/useOrderSubmission";
import { useDraftOrder } from "./hooks/useDraftOrder";
import { useGuestCsrfToken } from "./hooks/useGuestCsrfToken";
import { logger } from "./utils/logger";
import { CheckoutHeader } from "./components/CheckoutHeader";
import { CheckoutGate } from "./components/CheckoutGate";
import { ErrorRecoveryModal, type ErrorDetails } from "./components/ErrorRecoveryModal";
import { ShippingStep } from "./components/ShippingStep";
import { ShippingMethodSelect } from "./components/ShippingMethodSelect";
import { FreeShippingProgress } from "./components/FreeShippingProgress";
import { PaymentStep } from "./components/PaymentStep";
import { ReviewStep } from "./components/ReviewStep";
import { XPayPaymentPanel } from "./components/XPayPaymentPanel";
import { OrderSummary } from "./components/OrderSummary";
import { OrderSuccess } from "./components/OrderSuccess";
import { GuestAccountCreation } from "./components/GuestAccountCreation";
import {
  ResumeExpiredBanner,
  ResumeChangesBanner,
  ResumeOtherAccount,
  ResumeSignIn,
} from "./components/ResumeBanners";
import { toast } from "sonner";
import type { CheckoutStep } from "./types";
import { resolveRegion } from "@/lib/deliveryRegions";
import { useCartPricing } from "@/hooks/useCartPricing";
import { PricingFailedBanner } from "@/components/cart/PricingNotices";
import { formatRs, freeShippingProgressFor } from "@/lib/shipping";
import { basketParams, contentsFromCart, trackPixel, trackPurchase } from "@/lib/metaPixel";

export default function CheckoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeToken = searchParams.get("resume");
  const { data: session, status: sessionStatus } = useSession();
  const isAuthenticated = !!session?.user;
  const { items, kits, isHydrated, clearCart } = useCartStore();

  // The CSRF pair a guest's order needs, held in memory and handed to the order and payment server actions (F3)
  const {
    token: csrfToken,
    signature: csrfSignature,
    loading: csrfLoading,
  } = useGuestCsrfToken(!isAuthenticated && isHydrated);

  const [step, setStep] = useState<CheckoutStep>("shipping");
  const [isValidating, setIsValidating] = useState(false);
  const [showGate, setShowGate] = useState(true);

  // Error recovery modal state
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalError, setModalError] = useState("");
  const [errorDetails, setErrorDetails] = useState<ErrorDetails | undefined>();

  // Snapshot of the placed order for the success screen (cart is cleared on success)
  const [placedOrder, setPlacedOrder] = useState<{
    shippingName: string | null;
    deliveryEstimate: string | null;
    orderTotal: number;
    /** Set when an account was made with the order: it must be confirmed by email first */
    accountEmail: string | null;
  } | null>(null);

  // Bank-transfer order just placed — redirecting to the pending-verification
  // page (auth) or /track-order (guest) instead of the COD success screen
  const [bankTransferPlaced, setBankTransferPlaced] = useState<{
    orderId: string;
    orderNumber: string;
    displayNumber: string;
    account: string | null;
    total: number;
  } | null>(null);

  // Custom hooks
  const {
    formData,
    errors,
    updateField,
    updateSection,
    validateStep,
    clearForm,
    isHydrated: formHydrated,
    setShippingMethodId,
    setReceipt,
    applyDraftResume,
  } = useCheckoutForm(isAuthenticated, session?.user?.email);

  /**
   * XPay publishable configuration (spec 041 §5.3), resolved once per checkout render.
   *
   * `null` means "we could not confirm the gateway is usable", which fails safe: the
   * online option is hidden rather than shown and then broken (§8.2).
   */
  const [xpayConfig, setXpayConfig] = useState<XpayConfigResponse | null>(null);

  /**
   * Order awaiting embedded payment (spec 041 §2.1).
   *
   * Non-null means the order exists in `PENDING` and the panel is showing. The order is
   * already created, so there is nothing left to submit on this page — the customer's
   * next action is inside the XPay element.
   */
  const [xpayOrder, setXpayOrder] = useState<{
    orderId: string;
    orderNumber: string;
    displayNumber?: string;
    total: number;
  } | null>(null);

  const region = resolveRegion(formData.shipping.province, formData.shipping.city);
  const {
    methods: shippingMethods,
    selectedMethod,
    selectedId: shippingId,
    setSelectedId: setShippingId,
    loading: shippingMethodsLoading,
    error: shippingMethodsError,
    regionalDelivery,
    deliveryPending,
    settled: shippingMethodsSettled,
  } = useShippingMethods(region);

  // Every price on this page is the server's quote (spec 054 FE 4b). If the quote fails the page shows regular
  // prices and the order cannot be placed until one succeeds.
  // (Wait for the delivery methods first, so the first quote already carries the chosen one.)
  const pricing = useCartPricing({
    shippingMethod: selectedMethod,
    region,
    deliveryPending,
    enabled: isHydrated && !shippingMethodsLoading,
  });
  const { view } = pricing;
  const shippingCost = view.shippingCost;
  const freeShippingProgress = useMemo(
    () => freeShippingProgressFor(selectedMethod, view.subtotal),
    [selectedMethod, view.subtotal],
  );

  const {
    submitOrder,
    isSubmitting,
    orderNumber,
    displayNumber,
    error: submitError,
    markOrderComplete,
  } = useOrderSubmission(csrfToken, csrfSignature);

  const discount = view.discount;
  const total = view.total;

  // Why "Place order" is off right now (null when it is on)
  const submitBlockedReason =
    pricing.status === "error"
      ? "Prices could not be refreshed. Use Retry above, then place your order."
      : pricing.status !== "ready"
        ? "Updating prices…"
        : pricing.hasUnavailable
          ? "An item or kit in your cart is no longer available. Fix it in your cart first."
          : deliveryPending
            ? "Select a province first, to see the delivery charges."
            : null;

  // Abandoned-checkout recovery (Spec 039 — Feature 8): saves a draft from the
  // payment step onward and restores a saved checkout from ?resume={token}
  const {
    resumeStatus,
    resumeMessage,
    resumePatch,
    resumeNotices,
    dismissNotices,
    continueAsGuest,
    guestPending,
    guestError,
  } = useDraftOrder({
    resumeToken,
    accountEmail: session?.user?.email,
    isSessionLoading: sessionStatus === "loading",
    step,
    formData,
    totals: {
      subtotal: view.subtotal,
      shippingCost,
      discount,
      total,
    },
    appliedPromoCode: pricing.appliedCode,
    isAuthenticated,
    csrfToken,
    csrfSignature,
    enabled: !orderNumber && !bankTransferPlaced,
  });

  // Apply the resumed draft to the form (prefill + revalidated totals) and send the customer to the payment
  // step. With no email to go with it (an older API), or no province, stop at the first step, where the empty field is.
  useEffect(() => {
    if (resumeStatus !== "ready" || !resumePatch) return;
    applyDraftResume(resumePatch);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- applies a resumed draft once the server has returned it
    setStep(
      (resumePatch.shipping.email || formData.shipping.email) && resumePatch.shipping.province
        ? "payment"
        : "shipping",
    );
    if (resumePatch.shippingMethodId) {
      setShippingId(resumePatch.shippingMethodId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeStatus, resumePatch]);

  // Drop the resume param so a refresh does not re-trigger the restore
  const clearResumeParam = () => {
    if (typeof window !== "undefined" && resumeToken) {
      router.replace("/checkout");
    }
  };

  // A line saved without its size or colour cannot be ordered: the cart page says which one (spec 048)
  const needsOptionFor = useLinesNeedingOption(items);
  const choiceMissing = items.some(needsOptionFor);
  useEffect(() => {
    if (!choiceMissing || orderNumber) return;
    toast.error("Choose the missing size or colour before checking out.", { id: "choose-option" });
    router.push("/cart");
  }, [choiceMissing, orderNumber, router]);

  // Redirect if cart is empty (after hydration)
  useEffect(() => {
    // While a resume link is being restored (or its cart could not be rebuilt),
    // don't bounce the customer to the cart — the banner is shown instead
    if (resumeToken && resumeStatus !== "idle") {
      return;
    }
    if (isHydrated && items.length === 0 && kits.length === 0 && !orderNumber) {
      router.push("/cart");
    }
  }, [isHydrated, items, kits, orderNumber, router, resumeToken, resumeStatus]);

  // Meta Pixel InitiateCheckout, once per visit to the page, as soon as the cart is known (spec 071 §3)
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || !isHydrated || orderNumber) return;
    if (items.length === 0 && kits.length === 0) return;
    checkoutTracked.current = true;
    const contents = contentsFromCart(items, kits);
    const value = contents.reduce((sum, c) => sum + (c.item_price ?? 0) * c.quantity, 0);
    trackPixel("InitiateCheckout", basketParams(contents, value));
  }, [isHydrated, items, kits, orderNumber]);

  /**
   * Resolve XPay availability once per checkout render (spec 041 §5.3, §8.2).
   *
   * The option is only offered when this call succeeds *and* the gateway is enabled
   * with the breaker closed. The SDK script itself is loaded lazily by the panel
   * (§4.1), so this request is the only XPay-related work on the checkout page.
   */
  useEffect(() => {
    let cancelled = false;

    getXpayConfig()
      .then((response) => {
        if (cancelled) return;
        setXpayConfig(response.success && response.data ? response.data : null);
      })
      .catch(() => {
        if (!cancelled) setXpayConfig(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Remove a harvestable CSRF signature left in sessionStorage by the pre-041 build
  // (audit F3 §7.3). Runs for every visitor, not just guests, and is idempotent.
  useEffect(() => {
    purgeLegacyCsrfSignature();
  }, []);

  // Sync shipping method ID with form
  useEffect(() => {
    if (shippingId && shippingId !== formData.shippingMethodId) {
      setShippingMethodId(shippingId);
    }
  }, [shippingId, formData.shippingMethodId, setShippingMethodId]);

  // Step navigation handlers
  const handleShippingNext = async (): Promise<boolean> => {
    setIsValidating(true);
    const isValid = await validateStep("shipping");
    setIsValidating(false);

    if (isValid) {
      setStep("payment");
      logger.info("Moved to payment step");
    } else if (!region) {
      document.getElementById("province")?.focus();
    }

    // Reported back to ShippingStep so it only persists a validated address
    return isValid;
  };

  const handlePaymentNext = async () => {
    const isValid = await validateStep("payment");
    if (isValid) {
      trackPixel("AddPaymentInfo", {
        ...basketParams(contentsFromCart(items, kits), total),
        payment_type: formData.payment.method,
      });
      setStep("review");
      logger.info("Moved to review step");
    }
  };

  const handleSubmitOrder = async () => {
    logger.info("Starting order submission");

    // Prevent guest checkout if CSRF token is still loading
    if (!isAuthenticated && csrfLoading) {
      toast.error("Please wait while we prepare your checkout...");
      return;
    }

    // Prevent guest checkout if CSRF token failed to load
    if (!isAuthenticated && !csrfToken) {
      toast.error("Unable to process guest checkout. Please refresh the page and try again.");
      return;
    }

    // Final validation
    const isValid = await validateStep("review");
    if (!isValid) {
      toast.error("Please fix the errors before submitting");
      return;
    }

    if (submitBlockedReason) {
      toast.error(submitBlockedReason);
      return;
    }

    // Price the basket once more, right now (spec 054 FE 4b). A sale or deal may have ended, or a code run out,
    // since the shopper last looked. If the total is not the one on screen, show the new one and stop: the
    // shopper must see what they are paying before they pay it.
    const shownTotal = total;
    const fresh = await pricing.refreshNow();
    if (!fresh) {
      toast.error("Could not confirm your prices. Please try again.");
      return;
    }
    if (fresh.unavailable.some((u) => u.reason !== "OPTION_REQUIRED")) {
      toast.error("An item or kit in your cart is no longer available. Fix it in your cart first.");
      return;
    }
    if (fresh.totals.total !== shownTotal) {
      toast.error(
        `Prices changed: your total is now ${formatRs(fresh.totals.total)}. Please check your order and place it again.`,
      );
      return;
    }

    // Snapshot the order details BEFORE submitting — after a successful submit
    // the cart is cleared and the form is reset, so the success screen needs
    // this snapshot for delivery/total info
    const orderSnapshot = {
      shippingName: selectedMethod?.name ?? null,
      deliveryEstimate: selectedMethod?.duration ?? null,
      orderTotal: fresh.totals.total,
      accountEmail:
        !isAuthenticated && formData.guest.createAccount ? formData.shipping.email : null,
    };

    // What was bought, for the Meta Pixel Purchase: the cart is cleared once the order is placed (spec 071 §3)
    const pixelContents = contentsFromCart(items, kits);

    // The code is sent only if the server applied it (a code beaten by spend and save is not used)
    const result = await submitOrder(formData, {
      total: fresh.totals.total,
      promoCode: fresh.promo.status === "applied" ? fresh.promo.code : null,
    });

    if (result.success) {
      // Bank transfer → pending-verification page (auth) or /track-order (guest)
      if (formData.payment.method === "bank_transfer") {
        const snapshot = {
          orderId: result.orderId ?? "",
          orderNumber: result.orderNumber ?? "",
          displayNumber: result.displayNumber ?? "",
          account: formData.payment.account,
          total: orderSnapshot.orderTotal,
        };
        clearForm();
        setBankTransferPlaced(snapshot);
        trackPurchase(snapshot.orderNumber, pixelContents, snapshot.total, snapshot.displayNumber);

        if (isAuthenticated && snapshot.orderId) {
          const params = new URLSearchParams({
            orderNumber: snapshot.orderNumber,
            displayNumber: snapshot.displayNumber,
            account: snapshot.account ?? "",
            total: String(snapshot.total),
          });
          router.replace(`/orders/${snapshot.orderId}/pending?${params.toString()}`);
        } else if (snapshot.orderNumber) {
          router.replace(
            `/track-order?orderNumber=${encodeURIComponent(snapshot.displayNumber || snapshot.orderNumber)}`,
          );
        }
        logger.info("Bank transfer order placed", { orderNumber: snapshot.orderNumber });
        return;
      }

      // Embedded online payment (spec 041 §2.1): the order exists but is unpaid, so a
      // success screen here would tell the customer they had paid. Open the payment
      // panel instead, and keep both the cart and the form data (§6.5, §8.4) — neither
      // may be lost if the payment fails and the customer falls back to COD.
      if (result.needsPayment && result.orderId && result.orderNumber) {
        setXpayOrder({
          orderId: result.orderId,
          orderNumber: result.orderNumber,
          ...(result.displayNumber && { displayNumber: result.displayNumber }),
          total: orderSnapshot.orderTotal,
        });
        logger.info("XPay order created — awaiting embedded payment", {
          orderNumber: result.orderNumber,
        });
        return;
      }

      setPlacedOrder(orderSnapshot);
      clearForm();
      trackPurchase(
        result.orderNumber,
        pixelContents,
        orderSnapshot.orderTotal,
        result.displayNumber,
      );
      logger.info("Order placed successfully", { orderNumber: result.orderNumber });
    } else {
      // Expired/invalid receipt token — return the customer to the payment step
      // with receipt state cleared (shipping and other data stay intact)
      if (result.receiptExpired) {
        setReceipt(null);
        setStep("payment");
        toast.error("Your receipt upload expired — please upload it again");
        logger.warn("Receipt token rejected at order placement — returned to payment step");
        return;
      }

      // Show error recovery modal for order failures
      const errorMessage = result.error || "Order placement failed. Please try again.";
      setModalError(errorMessage);
      setErrorDetails({
        // Only a lost connection is told apart: the result carries no other backend code
        code: result.connectionLost ? "NETWORK_ERROR" : undefined,
        retryable: true,
      });
      setShowErrorModal(true);
      logger.error("Order submission failed", { error: errorMessage });
    }
  };

  // Show redirect screen for a just-placed bank-transfer order
  if (bankTransferPlaced) {
    return (
      <div className="min-h-screen bg-ibd-cream flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-[3px] border-ibd-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="font-body text-sm text-gray-500">
            Order {bankTransferPlaced.displayNumber || bankTransferPlaced.orderNumber} placed —
            taking you to your order status…
          </p>
        </div>
      </div>
    );
  }

  // Show success screen
  if (orderNumber) {
    return (
      <OrderSuccess
        orderNumber={orderNumber}
        displayNumber={displayNumber}
        isAuthenticated={isAuthenticated}
        shippingName={placedOrder?.shippingName}
        deliveryEstimate={placedOrder?.deliveryEstimate}
        orderTotal={placedOrder?.orderTotal}
        accountEmail={placedOrder?.accountEmail}
      />
    );
  }

  // Wait for hydration
  if (!isHydrated || !formHydrated) {
    return null;
  }

  // An account's saved checkout is held back from anyone else; this comes before the guest/login fork
  if (resumeStatus === "sign_in" && resumeToken && !isAuthenticated) {
    return (
      <ResumeSignIn
        resumeToken={resumeToken}
        pending={guestPending}
        error={guestError}
        onContinueAsGuest={() => {
          setShowGate(false); // they have chosen: the guest/login fork would only ask again
          void continueAsGuest();
        }}
      />
    );
  }
  if (resumeStatus === "other_account" && resumeToken) {
    return <ResumeOtherAccount resumeToken={resumeToken} signedInAs={session?.user?.email} />;
  }

  // The restore got no answer. The link is still good, so loading the page again retries it.
  const restoreFailedNotice = resumeStatus === "failed" && (
    <ResumeExpiredBanner
      title="We could not restore your checkout"
      actionLabel="Try again"
      message="We could not reach the shop. Check your connection and try again."
      onStartFresh={() => window.location.reload()}
    />
  );

  // Show gate for non-authenticated users when feature is enabled
  const shouldShowGate = features.checkoutGate && !isAuthenticated && showGate;

  if (shouldShowGate) {
    return (
      <CheckoutGate
        // Someone who came from an emailed link signs in and returns to that saved checkout
        returnTo={resumeToken ? `/checkout?resume=${encodeURIComponent(resumeToken)}` : "/checkout"}
        onGuestSelected={() => setShowGate(false)}
        notice={restoreFailedNotice}
      />
    );
  }

  /**
   * The backend confirmed PAID (spec 041 §6.5) — only now may the cart be cleared.
   *
   * The cart and the saved draft were deliberately kept while the order existed but was
   * unpaid, so a failed payment never costs the customer their basket or their address.
   * The delivery snapshot is built *before* clearing, while the shipping selection and
   * the cart total are still live.
   */
  const handleXPayPaid = () => {
    const paid = xpayOrder;
    const snapshot = {
      shippingName: selectedMethod?.name ?? null,
      deliveryEstimate: selectedMethod?.duration ?? null,
      orderTotal: paid?.total ?? total,
      accountEmail:
        !isAuthenticated && formData.guest.createAccount ? formData.shipping.email : null,
    };
    // The cart is still the paid order's until it is cleared just below
    trackPurchase(
      paid?.orderNumber,
      contentsFromCart(items, kits),
      snapshot.orderTotal,
      paid?.displayNumber,
    );

    clearCart();
    clearForm();
    removeSaved(CHECKOUT_FORM_KEY);

    setPlacedOrder(snapshot);
    setXpayOrder(null);
    if (paid?.orderNumber) {
      markOrderComplete(paid.orderNumber, xpayOrder?.displayNumber);
    }
    logger.info("XPay payment confirmed — checkout complete", { orderNumber: paid?.orderNumber });
  };

  /**
   * Escape hatch from the payment panel (spec 041 §2.2, §8.4).
   *
   * The unpaid XPay order is left behind as `PENDING` — nothing here cancels it, because
   * the customer may still pay it from their orders page, and the backend's sweeps close
   * whatever is abandoned. Cart, address and receipt are all untouched, so switching
   * costs one tap and no re-typing.
   */
  const handleSwitchFromXPay = (method: "cod" | "bank_transfer") => {
    setXpayOrder(null);
    updateField("payment", "method", method);
    setStep("payment");
    logger.info("Switched off XPay", { method });
  };

  /**
   * Embedded payment for an order that already exists (spec 041 §2.1).
   *
   * Rendered instead of the step flow: the order fixes the amount and the contents, so
   * there is nothing left to submit here, and showing the editable steps would invite
   * edits that the placed order cannot honour. The summary stays visible so the amount
   * being paid is never out of sight.
   */
  if (xpayOrder) {
    return (
      <div className="min-h-screen bg-ibd-cream">
        <CheckoutHeader step="payment" pricing={pricing} />

        <div className="max-w-300 mx-auto px-6 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
            <XPayPaymentPanel
              config={xpayConfig}
              orderId={xpayOrder.orderId}
              orderNumber={xpayOrder.orderNumber}
              displayNumber={xpayOrder.displayNumber}
              total={xpayOrder.total}
              customerName={formData.shipping.fullName}
              guestEmail={isAuthenticated ? undefined : formData.shipping.email}
              csrfToken={csrfToken}
              csrfSignature={csrfSignature}
              onPaid={handleXPayPaid}
              onSwitchMethod={handleSwitchFromXPay}
            />

            <OrderSummary pricing={pricing} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ibd-cream">
      <CheckoutHeader step={step} pricing={pricing} />

      <div className="max-w-300 mx-auto px-6 py-10">
        <div className="mb-6">
          <PricingFailedBanner
            status={pricing.status}
            error={pricing.error}
            onRetry={pricing.retry}
            blocksOrder
          />
        </div>

        {/* Abandoned-checkout recovery banners (Spec 039 — Feature 8) */}
        {resumeStatus === "expired" && (
          <ResumeExpiredBanner
            message={
              resumeMessage ??
              "This checkout link has expired (links last 72 hours). Start a fresh checkout to continue."
            }
            onStartFresh={clearResumeParam}
          />
        )}

        {restoreFailedNotice}

        {resumeStatus === "empty" && (
          <ResumeExpiredBanner
            title="Nothing left to restore"
            actionLabel="Back to Cart"
            message={
              resumeMessage ??
              "All items in this saved checkout are no longer available. Add new items to your cart to continue."
            }
            onStartFresh={() => router.replace("/cart")}
          />
        )}

        {resumeStatus === "ready" && (
          <ResumeChangesBanner notices={resumeNotices} onDismiss={dismissNotices} />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
          {/* Left: Steps */}
          <div>
            <AnimatePresence mode="wait">
              {/* Step 1: Shipping */}
              {step === "shipping" && (
                <>
                  <ShippingStep
                    data={formData.shipping}
                    errors={errors.shipping || {}}
                    isAuthenticated={isAuthenticated}
                    regionalDelivery={shippingMethodsSettled ? regionalDelivery : null}
                    guestCreateAccount={formData.guest.createAccount}
                    honeypot={formData.guest.honeypot}
                    setHoneypot={(value) => updateField("guest", "honeypot", value)}
                    onChange={(field, value) => updateField("shipping", field, value)}
                    onNext={handleShippingNext}
                    isValidating={isValidating}
                    useSeparateBilling={formData.useSeparateBilling}
                    setUseSeparateBilling={(value) => updateSection("useSeparateBilling", value)}
                    billingData={formData.billing}
                    billingErrors={errors.billing || {}}
                    onBillingChange={(field, value) => updateField("billing", field, value)}
                  />

                  {/* Free Shipping Progress */}
                  {freeShippingProgress && (
                    <div className="mt-5">
                      <FreeShippingProgress
                        threshold={freeShippingProgress.threshold}
                        remaining={freeShippingProgress.remaining}
                        isEligible={freeShippingProgress.isEligible}
                        percentage={freeShippingProgress.percentage}
                        methodName={selectedMethod?.name}
                      />
                    </div>
                  )}

                  {/* Shipping Method Selection */}
                  <div className="mt-5">
                    <ShippingMethodSelect
                      methods={shippingMethods}
                      deliveryPending={deliveryPending}
                      selectedId={shippingId}
                      loading={shippingMethodsLoading}
                      error={shippingMethodsError}
                      onSelect={setShippingId}
                      subtotal={view.subtotal}
                      currentShippingCost={shippingCost}
                    />
                  </div>

                  {/* Guest Account Creation */}
                  {!isAuthenticated && (
                    <div className="mt-5">
                      <GuestAccountCreation
                        data={formData.guest}
                        onChange={(field, value) => updateField("guest", field, value)}
                        error={errors.guest?.password}
                      />
                    </div>
                  )}
                </>
              )}

              {/* Step 2: Payment */}
              {step === "payment" && (
                <PaymentStep
                  data={formData.payment}
                  receipt={formData.receipt}
                  total={total}
                  showXpay={!!xpayConfig?.enabled}
                  gatewayUnavailable={!!xpayConfig?.unavailable}
                  onChange={(method) => updateField("payment", "method", method)}
                  onAccountChange={(account) => updateField("payment", "account", account)}
                  onReceiptUpload={(token, meta) =>
                    setReceipt({
                      token,
                      fileType: meta.fileType,
                      fileName: "",
                      uploadedAt: new Date().toISOString(),
                    })
                  }
                  onReceiptRemove={() => setReceipt(null)}
                  onBack={() => setStep("shipping")}
                  onNext={handlePaymentNext}
                />
              )}

              {/* Step 3: Review */}
              {step === "review" && (
                <ReviewStep
                  formData={formData}
                  isAuthenticated={isAuthenticated}
                  isSubmitting={isSubmitting}
                  error={submitError}
                  shippingMethodName={selectedMethod?.name || "Standard"}
                  onBack={() => setStep("payment")}
                  onEditShipping={() => setStep("shipping")}
                  onEditPayment={() => setStep("payment")}
                  onSubmit={handleSubmitOrder}
                  submitBlockedReason={submitBlockedReason}
                />
              )}
            </AnimatePresence>
          </div>

          {/* Right: Order Summary */}
          <OrderSummary pricing={pricing} />
        </div>
      </div>

      {/* Error Recovery Modal */}
      <ErrorRecoveryModal
        isOpen={showErrorModal}
        error={modalError}
        errorDetails={errorDetails}
        onClose={() => setShowErrorModal(false)}
        onRetry={handleSubmitOrder}
      />
    </div>
  );
}
