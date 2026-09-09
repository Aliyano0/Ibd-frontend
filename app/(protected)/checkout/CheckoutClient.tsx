/**
 * Refactored Checkout Client - Main Orchestrator
 * Manages checkout flow with modular components and custom hooks
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { AnimatePresence } from 'motion/react';
import { useCartStore } from '@/store/useCartStore';
import { fetchCSRFToken } from '@/lib/csrf';
import { features } from '@/lib/features';
import { useCheckoutForm } from './hooks/useCheckoutForm';
import { useShippingMethods } from './hooks/useShippingMethods';
import { useOrderSubmission } from './hooks/useOrderSubmission';
import { logger } from './utils/logger';
import { CheckoutHeader } from './components/CheckoutHeader';
import { CheckoutGate } from './components/CheckoutGate';
import { ErrorRecoveryModal, type ErrorDetails } from './components/ErrorRecoveryModal';
import { ShippingStep } from './components/ShippingStep';
import { ShippingMethodSelect } from './components/ShippingMethodSelect';
import { FreeShippingProgress } from './components/FreeShippingProgress';
import { PaymentStep } from './components/PaymentStep';
import { ReviewStep } from './components/ReviewStep';
import { OrderSummary } from './components/OrderSummary';
import { OrderSuccess } from './components/OrderSuccess';
import { GuestAccountCreation } from './components/GuestAccountCreation';
import Toast from '@/components/Toast';
import type { CheckoutStep } from './types';

export default function CheckoutClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const { items, subtotal, isHydrated, promoValidation } = useCartStore();

  const [step, setStep] = useState<CheckoutStep>('shipping');
  const [csrfToken, setCSRFToken] = useState<string | null>(null);
  const [csrfSignature, setCSRFSignature] = useState<string | null>(null);
  const [csrfLoading, setCsrfLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [isValidating, setIsValidating] = useState(false);
  const [showGate, setShowGate] = useState(true);

  // Error recovery modal state
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalError, setModalError] = useState('');
  const [errorDetails, setErrorDetails] = useState<ErrorDetails | undefined>();

  // Snapshot of the placed order for the success screen (cart is cleared on success)
  const [placedOrder, setPlacedOrder] = useState<{
    shippingName: string | null;
    deliveryEstimate: string | null;
    orderTotal: number;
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
  } = useCheckoutForm(isAuthenticated);

  const {
    methods: shippingMethods,
    selectedMethod,
    selectedId: shippingId,
    setSelectedId: setShippingId,
    shippingCost,
    freeShippingProgress,
    loading: shippingMethodsLoading,
    error: shippingMethodsError,
  } = useShippingMethods(subtotal());

  const { submitOrder, isSubmitting, orderNumber, error: submitError } = useOrderSubmission(csrfToken, csrfSignature);

  // Derived values - get discount from cart store's promo validation
  const discount = promoValidation?.valid ? (promoValidation.discountAmount ?? 0) : 0;
  const total = subtotal() + shippingCost - discount;

  // Redirect if cart is empty (after hydration)
  useEffect(() => {
    if (isHydrated && items.length === 0 && !orderNumber) {
      router.push('/cart');
    }
  }, [isHydrated, items, orderNumber, router]);

  // Fetch CSRF token for guest checkout with auto-refresh
  useEffect(() => {
    if (!isAuthenticated && isHydrated) {
      // Initial fetch
      setCsrfLoading(true);
      fetchCSRFToken().then((result) => {
        if (result) {
          setCSRFToken(result.token);
          setCSRFSignature(result.signature);
          logger.debug('CSRF token and signature fetched for guest checkout');
        } else {
          logger.warn('Failed to fetch CSRF token');
        }
        setCsrfLoading(false);
      });

      // Auto-refresh every 50 minutes (before 60-minute expiry)
      const refreshInterval = setInterval(() => {
        fetchCSRFToken().then((result) => {
          if (result) {
            setCSRFToken(result.token);
            setCSRFSignature(result.signature);
            logger.debug('CSRF token auto-refreshed');
          } else {
            logger.warn('CSRF token refresh failed');
          }
        });
      }, 50 * 60 * 1000); // 50 minutes

      // Cleanup interval on unmount
      return () => clearInterval(refreshInterval);
    }
  }, [isAuthenticated, isHydrated]);

  // Sync shipping method ID with form
  useEffect(() => {
    if (shippingId && shippingId !== formData.shippingMethodId) {
      setShippingMethodId(shippingId);
    }
  }, [shippingId, formData.shippingMethodId, setShippingMethodId]);

  // Toast helper
  const triggerToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2800);
  };

  // Step navigation handlers
  const handleShippingNext = async () => {
    setIsValidating(true);
    const isValid = await validateStep('shipping');
    setIsValidating(false);

    if (isValid) {
      setStep('payment');
      logger.info('Moved to payment step');
    }
  };

  const handlePaymentNext = async () => {
    const isValid = await validateStep('payment');
    if (isValid) {
      setStep('review');
      logger.info('Moved to review step');
    }
  };

  const handleSubmitOrder = async () => {
    logger.info('Starting order submission');

    // Prevent guest checkout if CSRF token is still loading
    if (!isAuthenticated && csrfLoading) {
      triggerToast('Please wait while we prepare your checkout...', 'error');
      return;
    }

    // Prevent guest checkout if CSRF token failed to load
    if (!isAuthenticated && !csrfToken) {
      triggerToast('Unable to process guest checkout. Please refresh the page and try again.', 'error');
      return;
    }

    // Final validation
    const isValid = await validateStep('review');
    if (!isValid) {
      triggerToast('Please fix the errors before submitting', 'error');
      return;
    }

    // Snapshot the order details BEFORE submitting — after a successful submit
    // the cart is cleared (subtotal()/total become 0) and the form is reset,
    // so the success screen needs this snapshot for delivery/total info
    const orderSnapshot = {
      shippingName: selectedMethod?.name ?? null,
      deliveryEstimate: selectedMethod?.duration ?? null,
      orderTotal: total,
    };

    // Pass promo code from cart store, not from formData
    const result = await submitOrder(
      formData,
      shippingCost,
      discount,
      promoValidation?.valid ? promoValidation.code : null
    );

    if (result.success) {
      setPlacedOrder(orderSnapshot);
      clearForm();
      logger.info('Order placed successfully', { orderNumber: result.orderNumber });
    } else {
      // Show error recovery modal for order failures
      const errorMessage = result.error || 'Order placement failed. Please try again.';
      setModalError(errorMessage);
      setErrorDetails({
        // Error code would come from backend response, not available in current result
        retryable: true,
      });
      setShowErrorModal(true);
      logger.error('Order submission failed', { error: errorMessage });
    }
  };

  // Show success screen
  if (orderNumber) {
    return (
      <OrderSuccess
        orderNumber={orderNumber}
        isAuthenticated={isAuthenticated}
        shippingName={placedOrder?.shippingName}
        deliveryEstimate={placedOrder?.deliveryEstimate}
        orderTotal={placedOrder?.orderTotal}
      />
    );
  }

  // Wait for hydration
  if (!isHydrated || !formHydrated) {
    return null;
  }

  // Show gate for non-authenticated users when feature is enabled
  const shouldShowGate = features.checkoutGate && !isAuthenticated && showGate;

  if (shouldShowGate) {
    return <CheckoutGate onGuestSelected={() => setShowGate(false)} />;
  }

  return (
    <div className="min-h-screen bg-ibd-cream">
      <CheckoutHeader step={step} />

      <div className="max-w-300 mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
          {/* Left: Steps */}
          <div>
            <AnimatePresence mode="wait">
              {/* Step 1: Shipping */}
              {step === 'shipping' && (
                <>
                  <ShippingStep
                    data={formData.shipping}
                    errors={errors.shipping || {}}
                    isAuthenticated={isAuthenticated}
                    guestCreateAccount={formData.guest.createAccount}
                    honeypot={formData.guest.honeypot}
                    setHoneypot={(value) => updateField('guest', 'honeypot', value)}
                    onChange={(field, value) => updateField('shipping', field, value)}
                    onNext={handleShippingNext}
                    isValidating={isValidating}
                    useSeparateBilling={formData.useSeparateBilling}
                    setUseSeparateBilling={(value) => updateSection('useSeparateBilling', value)}
                    billingData={formData.billing}
                    billingErrors={errors.billing || {}}
                    onBillingChange={(field, value) => updateField('billing', field, value)}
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
                      selectedId={shippingId}
                      loading={shippingMethodsLoading}
                      error={shippingMethodsError}
                      onSelect={setShippingId}
                      subtotal={subtotal()}
                      currentShippingCost={shippingCost}
                    />
                  </div>

                  {/* Guest Account Creation */}
                  {!isAuthenticated && (
                    <div className="mt-5">
                      <GuestAccountCreation
                        data={formData.guest}
                        onChange={(field, value) => updateField('guest', field, value)}
                      />
                    </div>
                  )}
                </>
              )}

              {/* Step 2: Payment */}
              {step === 'payment' && (
                <PaymentStep
                  data={formData.payment}
                  onChange={(method) => updateField('payment', 'method', method)}
                  onBack={() => setStep('shipping')}
                  onNext={handlePaymentNext}
                />
              )}

              {/* Step 3: Review */}
              {step === 'review' && (
                <ReviewStep
                  formData={formData}
                  isAuthenticated={isAuthenticated}
                  isSubmitting={isSubmitting}
                  error={submitError}
                  shippingMethodName={selectedMethod?.name || 'Standard'}
                  onBack={() => setStep('payment')}
                  onEditShipping={() => setStep('shipping')}
                  onEditPayment={() => setStep('payment')}
                  onSubmit={handleSubmitOrder}
                />
              )}
            </AnimatePresence>
          </div>

          {/* Right: Order Summary */}
          <OrderSummary
            shippingCost={shippingCost}
            discount={discount}
            total={total}
            onPromoApplied={() => triggerToast('Promo code applied')}
          />
        </div>
      </div>

      {/* Toast Notification */}
      <Toast message={toastMsg} show={showToast} type={toastType} />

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
