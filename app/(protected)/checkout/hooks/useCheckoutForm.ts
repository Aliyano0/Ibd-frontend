/**
 * Checkout form state management hook
 * Handles form data, validation, persistence, and updates
 */

import { useState, useEffect, useCallback } from 'react';
import { useUserStore } from '@/store/userStore';
import { useFormPersistence } from './useFormPersistence';
import { validateShippingForm } from '../utils/validation';
import { logger } from '../utils/logger';
import type {
  CheckoutFormData,
  CheckoutErrors,
  CheckoutStep,
  ShippingFormData,
} from '../types';

const INITIAL_FORM_DATA: CheckoutFormData = {
  shipping: {
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    province: 'Sindh',
    postalCode: '',
    saveAddress: true,
  },
  billing: null,
  useSeparateBilling: false,
  payment: {
    method: 'cod',
  },
  shippingMethodId: '',
  promo: {
    code: null,
    applied: false,
  },
  guest: {
    createAccount: false,
    password: '',
    honeypot: '',
  },
};

export function useCheckoutForm(isAuthenticated: boolean) {
  const { profile } = useUserStore();
  const [isHydrated, setIsHydrated] = useState(false);
  const [errors, setErrors] = useState<CheckoutErrors>({});

  // Initialize form with profile data if authenticated
  const getInitialFormData = useCallback((): CheckoutFormData => {
    if (!isAuthenticated || !profile) {
      return INITIAL_FORM_DATA;
    }

    return {
      ...INITIAL_FORM_DATA,
      shipping: {
        fullName: profile.name ?? '',
        email: profile.email ?? '',
        phone: profile.phone ?? '',
        address: profile.address ?? '',
        city: profile.city ?? '',
        province: 'Sindh', // Not stored in profile
        postalCode: '', // Not stored in profile
        saveAddress: true,
      },
    };
  }, [isAuthenticated, profile]);

  const [formData, setFormData] = useState<CheckoutFormData>(getInitialFormData);
  const [hasRestoredData, setHasRestoredData] = useState(false);

  // Form persistence (only for guest users to avoid privacy issues)
  const { savedData, save, clear } = useFormPersistence<CheckoutFormData>(
    'checkout-form'
  );

  // Clear localStorage when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      clear();
    }
  }, [isAuthenticated, clear]);

  // Load from localStorage on mount (guest only, one-time)
  useEffect(() => {
    if (!isAuthenticated && savedData && !hasRestoredData) {
      setFormData((prev) => ({
        ...prev,
        ...savedData,
        // Don't restore password or honeypot
        guest: {
          ...savedData.guest,
          password: '',
          honeypot: '',
        },
      }));
      logger.info('Restored form data from localStorage');
      setHasRestoredData(true);
    }
    setIsHydrated(true);
  }, [isAuthenticated, savedData, hasRestoredData]);

  // Auto-save to localStorage (debounced, guest only)
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      const timer = setTimeout(() => {
        save(formData);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [formData, isHydrated, isAuthenticated, save]);

  // Initialize billing data when separate billing is enabled
  useEffect(() => {
    if (formData.useSeparateBilling && !formData.billing) {
      setFormData((prev) => ({
        ...prev,
        billing: {
          fullName: '',
          email: '',
          phone: '',
          address: '',
          city: '',
          province: 'Sindh',
          postalCode: '',
        },
      }));
    }
  }, [formData.useSeparateBilling, formData.billing]);

  // Update single field
  const updateField = useCallback(
    (section: keyof CheckoutFormData, field: string, value: any) => {
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...(prev[section] as any),
          [field]: value,
        },
      }));

      // Clear error for this field (only for sections that have error tracking)
      const errorSections: Array<keyof CheckoutErrors> = ['shipping', 'billing', 'payment', 'guest'];
      if (errorSections.includes(section as keyof CheckoutErrors)) {
        setErrors((prev) => ({
          ...prev,
          [section]: {
            ...(prev[section as keyof CheckoutErrors] as any),
            [field]: undefined,
          },
        }));
      }
    },
    []
  );

  // Update entire section
  const updateSection = useCallback(
    (section: keyof CheckoutFormData, data: any) => {
      setFormData((prev) => ({
        ...prev,
        [section]: data,
      }));

      // Clear errors for this section
      setErrors((prev) => ({
        ...prev,
        [section]: {},
      }));
    },
    []
  );

  // Validate specific step
  const validateStep = useCallback(
    async (step: CheckoutStep): Promise<boolean> => {
      let stepErrors: CheckoutErrors = {};

      switch (step) {
        case 'shipping':
          const shippingErrors = validateShippingForm(formData.shipping);
          if (Object.keys(shippingErrors).length > 0) {
            stepErrors.shipping = shippingErrors;
          }

          // If separate billing, validate it too
          if (formData.useSeparateBilling && formData.billing) {
            const billingErrors = validateShippingForm(formData.billing as any);
            if (Object.keys(billingErrors).length > 0) {
              stepErrors.billing = billingErrors;
            }
          }
          break;

        case 'payment':
          // COD doesn't need validation currently
          // Future: Add validation for bank transfer
          break;

        case 'review':
          // Final validation before submission
          const finalShippingErrors = validateShippingForm(formData.shipping);
          if (Object.keys(finalShippingErrors).length > 0) {
            stepErrors.shipping = finalShippingErrors;
          }

          // Validate guest account creation if enabled
          if (!isAuthenticated && formData.guest.createAccount) {
            if (!formData.guest.password || formData.guest.password.length < 8) {
              stepErrors.guest = {
                password: 'Password must be at least 8 characters',
              };
            }
          }
          break;
      }

      setErrors(stepErrors);
      const isValid = Object.keys(stepErrors).length === 0;

      if (!isValid) {
        logger.warn('Step validation failed', { step, errors: stepErrors });
      }

      return isValid;
    },
    [formData, isAuthenticated]
  );

  // Clear form and persistence
  const clearForm = useCallback(() => {
    clear();
    setFormData(getInitialFormData());
    setErrors({});
    logger.info('Form cleared');
  }, [clear, getInitialFormData]);

  // Set shipping method ID
  const setShippingMethodId = useCallback((id: string) => {
    setFormData((prev) => ({
      ...prev,
      shippingMethodId: id,
    }));
  }, []);

  return {
    formData,
    errors,
    updateField,
    updateSection,
    validateStep,
    clearForm,
    isHydrated,
    setShippingMethodId,
  };
}
