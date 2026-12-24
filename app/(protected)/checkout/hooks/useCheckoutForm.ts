/**
 * Checkout form state management hook
 * Handles form data, validation, persistence, and updates
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { useUserStore } from "@/store/userStore";
import { CHECKOUT_FORM_KEY, withoutPassword } from "@/lib/savedCheckoutForm";
import { useFormPersistence } from "./useFormPersistence";
import { validatePassword, validateShippingForm } from "../utils/validation";
import { logger } from "../utils/logger";
import type {
  CheckoutFormData,
  CheckoutErrors,
  CheckoutStep,
  ShippingFormData,
  BillingFormData,
  PaymentFormData,
  ReceiptState,
} from "../types";

/** What a guest's browser keeps. `provinceAsked` is missing from forms saved while Sindh was still preselected (spec 060). */
type SavedCheckoutForm = CheckoutFormData & { provinceAsked?: boolean };

const INITIAL_FORM_DATA: CheckoutFormData = {
  shipping: {
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    province: "", // chosen by the shopper, never assumed: delivery is priced by it (spec 060)
    postalCode: "",
    saveAddress: true,
  },
  billing: null,
  useSeparateBilling: false,
  payment: {
    method: "cod",
    account: null,
  },
  shippingMethodId: "",
  promo: {
    code: null,
    applied: false,
  },
  guest: {
    createAccount: false,
    password: "",
    honeypot: "",
  },
  receipt: null,
};

export function useCheckoutForm(isAuthenticated: boolean, accountEmail?: string | null) {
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
        fullName: profile.name ?? "",
        email: profile.email ?? "",
        phone: profile.phone ?? "",
        address: profile.address ?? "",
        city: profile.city ?? "",
        province: "", // Not stored in profile
        postalCode: "", // Not stored in profile
        saveAddress: true,
      },
    };
  }, [isAuthenticated, profile]);

  const [formData, setFormData] = useState<CheckoutFormData>(getInitialFormData);
  const [hasRestoredData, setHasRestoredData] = useState(false);
  /** Delivery fields the shopper has changed: the profile never writes over those, even when left empty */
  const editedShipping = useRef(new Set<string>());

  // Opened directly, the page renders before sign-in has loaded, so the form starts empty and the profile arrives
  // later (spec 055 §22). It fills empty fields only: a saved address or checkout may already have filled some.
  useEffect(() => {
    if (!isAuthenticated || !profile) return;
    // The stored profile can still be a previous account's until the new one has loaded
    if (accountEmail && profile.email !== accountEmail) return;
    const known = {
      fullName: profile.name,
      email: profile.email,
      phone: profile.phone,
      address: profile.address,
      city: profile.city,
    };
    setFormData((prev) => {
      const missing = Object.entries(known).filter(
        ([field, value]) =>
          value &&
          !prev.shipping[field as keyof typeof known] &&
          !editedShipping.current.has(field),
      );
      if (missing.length === 0) return prev;
      return { ...prev, shipping: { ...prev.shipping, ...Object.fromEntries(missing) } };
    });
  }, [isAuthenticated, accountEmail, profile]);

  // Form persistence (only for guest users to avoid privacy issues)
  const { savedData, save, clear } = useFormPersistence<SavedCheckoutForm>(CHECKOUT_FORM_KEY);

  // Clear localStorage when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      clear();
    }
  }, [isAuthenticated, clear]);

  // Load from localStorage on mount (guest only, one-time)
  useEffect(() => {
    if (!isAuthenticated && savedData && !hasRestoredData) {
      const { provinceAsked, ...saved } = savedData;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restores the guest form from localStorage, which only the browser has
      setFormData((prev) => ({
        ...prev,
        ...saved,
        // "Sindh" in a form saved before the province was asked for may only be the old default
        ...(provinceAsked
          ? {}
          : {
              shipping: { ...saved.shipping, province: "" },
              billing: saved.billing && { ...saved.billing, province: "" },
            }),
        // Don't restore password or honeypot
        guest: {
          ...saved.guest,
          password: "",
          honeypot: "",
        },
      }));
      logger.info("Restored form data from localStorage");
      setHasRestoredData(true);
    }
    setIsHydrated(true);
  }, [isAuthenticated, savedData, hasRestoredData]);

  // Auto-save to localStorage (debounced, guest only)
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      const timer = setTimeout(() => {
        save({ ...withoutPassword(formData), provinceAsked: true });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [formData, isHydrated, isAuthenticated, save]);

  // Initialize billing data when separate billing is enabled
  useEffect(() => {
    if (formData.useSeparateBilling && !formData.billing) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- gives the billing form its empty fields when it is switched on
      setFormData((prev) => ({
        ...prev,
        billing: {
          fullName: "",
          email: "",
          phone: "",
          address: "",
          city: "",
          province: "",
          postalCode: "",
        },
      }));
    }
  }, [formData.useSeparateBilling, formData.billing]);

  // Update single field
  const updateField = useCallback(
    (section: keyof CheckoutFormData, field: string, value: unknown) => {
      if (section === "shipping") editedShipping.current.add(field);
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...(prev[section] as object),
          [field]: value,
        },
      }));

      // Clear error for this field (only for sections that have error tracking)
      const errorSections: Array<keyof CheckoutErrors> = [
        "shipping",
        "billing",
        "payment",
        "guest",
      ];
      if (errorSections.includes(section as keyof CheckoutErrors)) {
        setErrors((prev) => ({
          ...prev,
          [section]: {
            ...(prev[section as keyof CheckoutErrors] as object),
            [field]: undefined,
          },
        }));
      }
    },
    [],
  );

  // Update entire section
  const updateSection = useCallback(
    (section: keyof CheckoutFormData, data: CheckoutFormData[keyof CheckoutFormData]) => {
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
    [],
  );

  // Restore a resumed draft (Spec 039 — Feature 8).
  // Prefills shipping/billing/payment/shipping method from the draft. The
  // receipt is deliberately NOT restored — a fresh receipt is always required.
  const applyDraftResume = useCallback(
    (patch: {
      shipping: Partial<ShippingFormData>;
      billing: BillingFormData | null;
      useSeparateBilling: boolean;
      payment: PaymentFormData;
      shippingMethodId: string | null;
    }) => {
      setFormData((prev) => {
        const shipping = { ...prev.shipping, ...patch.shipping };
        const email = shipping.email;
        return {
          ...prev,
          shipping,
          // Draft addresses carry no email (OrderAddress has no email field), so
          // billing reuses the shipping email collected in this session
          billing: patch.billing
            ? { ...patch.billing, email: patch.billing.email || email }
            : prev.billing,
          useSeparateBilling: patch.useSeparateBilling,
          payment: patch.payment,
          shippingMethodId: patch.shippingMethodId ?? prev.shippingMethodId,
          // Never restore guest credentials
          guest: { ...prev.guest, password: "", honeypot: "" },
          // Receipt state is never restored — a fresh receipt is required
          receipt: null,
        };
      });
      setErrors({});
      logger.info("Checkout form restored from draft");
    },
    [],
  );

  // Validate specific step
  const validateStep = useCallback(
    async (step: CheckoutStep): Promise<boolean> => {
      const stepErrors: CheckoutErrors = {};

      switch (step) {
        case "shipping":
          const shippingErrors = validateShippingForm(formData.shipping);
          if (Object.keys(shippingErrors).length > 0) {
            stepErrors.shipping = shippingErrors;
          }

          // If separate billing, validate it too
          if (formData.useSeparateBilling && formData.billing) {
            const billingErrors = validateShippingForm(formData.billing);
            if (Object.keys(billingErrors).length > 0) {
              stepErrors.billing = billingErrors;
            }
          }
          break;

        case "payment":
          // COD doesn't need validation currently
          // Bank transfer requires an account selection + uploaded receipt (Spec 039)
          if (formData.payment.method === "bank_transfer") {
            const paymentErrors: Record<string, string> = {};
            if (!formData.payment.account) {
              paymentErrors.account = "Please select a bank account or mobile wallet";
            }
            if (!formData.receipt?.token) {
              paymentErrors.receipt = "Please upload your payment receipt before continuing";
            }
            if (Object.keys(paymentErrors).length > 0) {
              stepErrors.payment = paymentErrors;
            }
          }
          break;

        case "review":
          // Final validation before submission
          const finalShippingErrors = validateShippingForm(formData.shipping);
          if (Object.keys(finalShippingErrors).length > 0) {
            stepErrors.shipping = finalShippingErrors;
          }

          break;
      }

      // An account made with the order needs a password the server accepts. It is asked for in the first step, so it
      // is checked there, and once more before the order is sent.
      if (step !== "payment" && !isAuthenticated && formData.guest.createAccount) {
        const [problem] = validatePassword(formData.guest.password).errors;
        if (problem) stepErrors.guest = { password: problem };
      }

      setErrors(stepErrors);
      const isValid = Object.keys(stepErrors).length === 0;

      if (!isValid) {
        logger.warn("Step validation failed", { step, errors: stepErrors });
      }

      return isValid;
    },
    [formData, isAuthenticated],
  );

  // Clear form and persistence
  const clearForm = useCallback(() => {
    clear();
    setFormData(getInitialFormData());
    setErrors({});
    logger.info("Form cleared");
  }, [clear, getInitialFormData]);

  // Set shipping method ID
  const setShippingMethodId = useCallback((id: string) => {
    setFormData((prev) => ({
      ...prev,
      shippingMethodId: id,
    }));
  }, []);

  // Set receipt state (uploaded token) — Spec 039
  const setReceipt = useCallback((receipt: ReceiptState | null) => {
    setFormData((prev) => ({
      ...prev,
      receipt,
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
    setReceipt,
    applyDraftResume,
  };
}
