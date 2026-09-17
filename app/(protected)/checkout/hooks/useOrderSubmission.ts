/**
 * Order submission hook
 * Handles order placement, error handling, and success state
 */

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { placeOrder } from '@/app/actions/orders';
import { validatePromoCode } from '@/app/actions/promoCode';
import { useCartStore } from '@/store/useCartStore';
import { normalizePhone } from '@/lib/validators/checkout';
import { logger } from '../utils/logger';
import type { CheckoutFormData, OrderSubmissionResult } from '../types';
import type { CreateOrderData } from '@/types/api';

export function useOrderSubmission(csrfToken: string | null, csrfSignature: string | null) {
  const router = useRouter();
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const { items, subtotal, clearCart } = useCartStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitOrder = useCallback(
    async (
      formData: CheckoutFormData,
      shippingCost: number,
      discount: number,
      promoCode: string | null = null
    ): Promise<OrderSubmissionResult> => {
      logger.info('Submitting order', { itemCount: items.length });

      setIsSubmitting(true);
      setError(null);

      // Honeypot check
      if (formData.guest.honeypot) {
        logger.warn('Honeypot triggered', { value: formData.guest.honeypot });
        setError('Unable to process order. Please try again.');
        setIsSubmitting(false);
        return { success: false };
      }

      try {
        // Guest checkout requires CSRF token
        if (!isAuthenticated && !csrfToken) {
          logger.error('CSRF token missing for guest checkout');
          setError('Session token missing. Please refresh the page and try again.');
          setIsSubmitting(false);
          return {
            success: false,
            error: 'CSRF token missing'
          };
        }

        // Re-validate promo code if provided (prevent expired/invalid codes)
        let freshDiscount = discount;
        if (promoCode) {
          logger.info('Re-validating promo code before order submission', { code: promoCode });

          const freshValidation = await validatePromoCode({
            code: promoCode,
            subtotal: subtotal()
          });

          if (!freshValidation.success || !freshValidation.data?.valid) {
            const errorMsg = freshValidation.data?.message ||
              'Promo code is no longer valid. Please remove it and try again.';

            logger.warn('Promo code re-validation failed', {
              code: promoCode,
              message: errorMsg
            });

            setError(errorMsg);
            setIsSubmitting(false);
            return {
              success: false,
              error: errorMsg
            };
          }

          // Use fresh discount amount
          freshDiscount = freshValidation.data.discountAmount || 0;

          if (freshDiscount !== discount) {
            logger.info('Promo discount updated from fresh validation', {
              oldDiscount: discount,
              newDiscount: freshDiscount
            });
          }
        }

        // Normalize phone numbers
        const normalizedShippingPhone = normalizePhone(formData.shipping.phone);
        const normalizedBillingPhone = formData.useSeparateBilling && formData.billing
          ? normalizePhone(formData.billing.phone)
          : normalizedShippingPhone;

        // Prepare order data
        const orderData: CreateOrderData = {
          shippingAddress: {
            fullName: formData.shipping.fullName,
            phoneNumber: normalizedShippingPhone,
            addressLine1: formData.shipping.address,
            addressLine2: '',
            city: formData.shipping.city,
            state: formData.shipping.province,
            postalCode: formData.shipping.postalCode,
            country: 'Pakistan',
          },
          billingAddress: formData.useSeparateBilling && formData.billing
            ? {
                fullName: formData.billing.fullName,
                phoneNumber: normalizedBillingPhone,
                addressLine1: formData.billing.address,
                addressLine2: '',
                city: formData.billing.city,
                state: formData.billing.province,
                postalCode: formData.billing.postalCode,
                country: 'Pakistan',
              }
            : {
                fullName: formData.shipping.fullName,
                phoneNumber: normalizedShippingPhone,
                addressLine1: formData.shipping.address,
                addressLine2: '',
                city: formData.shipping.city,
                state: formData.shipping.province,
                postalCode: formData.shipping.postalCode,
                country: 'Pakistan',
              },
          paymentMethod: formData.payment.method.toUpperCase() as 'COD' | 'BANK_TRANSFER',
          // Bank transfer requires the pre-uploaded receipt token + selected account
          ...(formData.payment.method === 'bank_transfer' && {
            paymentAccountSelected: formData.payment.account ?? undefined,
            receiptToken: formData.receipt?.token,
          }),
          notes: '',
          sameAsShipping: !formData.useSeparateBilling,
          _honeypot: formData.guest.honeypot,

          // Promo code and validation (use fresh discount)
          promoCode: promoCode || undefined,
          shippingMethodId: formData.shippingMethodId,
          expectedTotal: subtotal() + shippingCost - freshDiscount,

          // Guest-specific fields
          ...(!isAuthenticated && {
            guestEmail: formData.shipping.email,
            guestPhone: normalizedShippingPhone,
            guestFullName: formData.shipping.fullName,
            items: items.map((item) => ({
              productId: item.id,
              quantity: item.quantity,
            })),
            createAccount: formData.guest.createAccount,
            password: formData.guest.createAccount ? formData.guest.password : undefined,
          }),
        };

        // Use server action for both authenticated and guest checkout
        // Server actions automatically forward cookies and bypass CORS
        const response = await placeOrder(
          orderData,
          !isAuthenticated ? csrfToken : undefined,
          !isAuthenticated ? csrfSignature : undefined
        );

        if (response.success && response.data) {
          logger.info('Order placed successfully', {
            orderNumber: response.data.orderNumber,
          });

          setOrderNumber(response.data.orderNumber);
          clearCart();

          // Clear form persistence
          if (typeof window !== 'undefined') {
            localStorage.removeItem('checkout-form');
          }

          return {
            success: true,
            orderNumber: response.data.orderNumber,
            orderId: response.data.id,
          };
        } else {
          logger.error('Order placement failed', {
            message: response.message,
            code: response.error?.code,
          });

          const errorMsg = getErrorMessage(response.error?.code, response.message);
          setError(errorMsg);

          // Receipt token rejected (invalid/expired) — the customer must
          // re-upload. CheckoutClient uses this flag to send the customer back
          // to the payment step with receipt state cleared (shipping data intact).
          const isReceiptTokenError =
            response.error?.code === 'RECEIPT_TOKEN_INVALID' ||
            /receipt token/i.test(response.message || '');

          return {
            success: false,
            error: errorMsg,
            ...(isReceiptTokenError && { receiptExpired: true }),
          };
        }
      } catch (err: any) {
        logger.error('Order submission error', { error: err.message });
        setError(err.message || 'An unexpected error occurred. Please try again.');
        return { success: false };
      } finally {
        setIsSubmitting(false);
      }
    },
    [items, subtotal, isAuthenticated, csrfToken, clearCart]
  );

  return {
    submitOrder,
    isSubmitting,
    orderNumber,
    error,
  };
}

/**
 * Get user-friendly error message based on error code
 */
function getErrorMessage(errorCode?: string, defaultMessage?: string): string {
  switch (errorCode) {
    case 'PRICE_MISMATCH':
      return 'The order total has changed. This may be due to price updates or promo code changes. Please review your order and try again.';

    case 'INSUFFICIENT_STOCK':
      return 'One or more items in your cart are no longer available in the requested quantity. Please review your cart and try again.';

    case 'CSRF_TOKEN_INVALID':
      return 'Your session has expired. Please refresh the page and try again.';

    case 'PROMO_CODE_EXPIRED':
      return 'The promo code has expired. Please remove it and try again.';

    case 'PROMO_CODE_USAGE_LIMIT':
      return 'This promo code has reached its usage limit.';

    default:
      return defaultMessage || 'Failed to place order. Please try again.';
  }
}
