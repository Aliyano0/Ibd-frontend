/**
 * Shipping address form step
 */

"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { checkEmailAvailability } from "@/app/actions/auth";
import { getUserAddresses, addAddress, updateAddress } from "@/app/actions/user";
import RegionSelect from "@/components/address/RegionSelect";
import RuralDeliveryNote from "@/components/delivery/RuralDeliveryNote";
import { needsProvinceCheck, rememberSindh } from "@/lib/confirmedSindhAddresses";
import { readableProvince, resolveRegion } from "@/lib/deliveryRegions";
import { toast } from "sonner";
import type { Address } from "@/types/api";
import type {
  ShippingFormData,
  ShippingFormErrors,
  BillingFormData,
  BillingFormErrors,
} from "../types";

interface ShippingStepProps {
  data: ShippingFormData;
  errors: ShippingFormErrors;
  isAuthenticated: boolean;
  /** Delivery is priced by region (spec 060); null until the delivery methods have been asked for */
  regionalDelivery: boolean | null;
  guestCreateAccount: boolean;
  honeypot: string;
  setHoneypot: (value: string) => void;
  onChange: (field: keyof ShippingFormData, value: string | boolean) => void;
  /**
   * Advance to the payment step. Returns whether validation passed (the parent
   * owns validation), so this step can persist a new address only for data that
   * actually validated instead of optimistically writing it first.
   */
  onNext: () => void | Promise<boolean | void>;
  isValidating?: boolean;
  // Billing address props
  useSeparateBilling: boolean;
  setUseSeparateBilling: (value: boolean) => void;
  billingData: BillingFormData | null;
  billingErrors: BillingFormErrors;
  onBillingChange: (field: keyof BillingFormData, value: string | boolean) => void;
}

const inputCls = (err?: string) =>
  `w-full px-4 py-2.5 border rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all bg-white ${
    err
      ? "border-red-300 focus:ring-red-200 focus:border-red-400"
      : "border-gray-200 focus:ring-ibd-navy/20 focus:border-ibd-navy"
  }`;

const labelCls = "block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5";
const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.18 } },
};

function Field({
  label,
  error,
  children,
  className = "",
  id,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      {children}
      {error && (
        <p className="font-body text-xs text-red-500 mt-1.5 flex items-center gap-1">
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

function StepIcon({ d }: { d: string }) {
  return (
    <svg
      className="w-4 h-4 text-ibd-navy"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export function ShippingStep({
  data,
  errors,
  isAuthenticated,
  regionalDelivery,
  guestCreateAccount,
  honeypot,
  setHoneypot,
  onChange,
  onNext,
  isValidating = false,
  useSeparateBilling,
  setUseSeparateBilling,
  billingData,
  billingErrors,
  onBillingChange,
}: ShippingStepProps) {
  const [emailCheckError, setEmailCheckError] = useState<string>("");
  const [checkingEmail, setCheckingEmail] = useState(false);

  // ── Saved addresses (Spec 040 §8) ──────────────────────────────
  // Authenticated customers pick from their address book instead of retyping.
  // Selecting a card copies its fields into the existing form state — no schema
  // change is involved (the order still stores an address snapshot).
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const regionsKnown = regionalDelivery !== null;

  /** A saved "Sindh" address the shopper is being asked about (see `confirmedSindhAddresses`) */
  const [uncheckedAddress, setUncheckedAddress] = useState<Address | null>(null);
  const region = resolveRegion(data.province, data.city);

  const applySavedAddress = (address: Address) => {
    const unchecked = regionalDelivery === true && needsProvinceCheck(address);
    setUncheckedAddress(unchecked ? address : null);
    setSelectedAddressId(address.id);
    onChange("fullName", address.fullName);
    onChange("phone", address.phoneNumber);
    onChange("address", address.addressLine1);
    onChange("city", address.city);
    onChange("province", unchecked ? "" : readableProvince(address.state));
    onChange("postalCode", address.postalCode);
  };

  const handleRegion = ({ province, city }: { province: string; city: string }) => {
    onChange("province", province);
    if (!uncheckedAddress) {
      onChange("city", city);
      return;
    }
    // The saved city may be an area of Karachi ("Landhi"): keep it, in the street address, when Karachi is picked
    const toKarachi = resolveRegion(province, city) === "KARACHI";
    const plain = uncheckedAddress.addressLine1;
    const withArea = `${plain}, ${uncheckedAddress.city}`;
    onChange("city", toKarachi ? city : uncheckedAddress.city);
    if (data.address === plain || data.address === withArea) {
      onChange("address", toKarachi ? withArea : plain);
    }
  };

  /** The shopper has answered for an old saved address: correct it, or remember that Sindh was right. Best effort. */
  const settleUncheckedAddress = () => {
    if (!uncheckedAddress || !region) return;
    if (region === "SINDH") {
      rememberSindh({ ...uncheckedAddress, city: data.city });
    }
    if (region !== "SINDH" || data.city !== uncheckedAddress.city) {
      void updateAddress(uncheckedAddress.id, {
        state: data.province,
        city: data.city,
        ...(region === "KARACHI" ? { addressLine1: data.address } : {}),
      }).catch(() => null);
    }
    setUncheckedAddress(null);
  };

  useEffect(() => {
    // Wait until it is known whether delivery is priced by region: an old saved province may have to be asked for
    if (!isAuthenticated || !regionsKnown) return;

    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the saved-address request; the flag belongs to it
    setAddressesLoading(true);

    void (async () => {
      try {
        const response = await getUserAddresses();
        if (cancelled) return;
        if (response.success && response.data) {
          setAddresses(response.data);
          // Preselect the default address so the common case needs no clicks
          const preferred = response.data.find((a) => a.isDefault);
          if (preferred) applySavedAddress(preferred);
        }
      } catch {
        // Silent: a missing address book must never block checkout
      } finally {
        if (!cancelled) setAddressesLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, regionsKnown]);

  /**
   * Continue to the next step. Honours the existing "save this address" checkbox:
   * a manually-typed address is written to the book, while a selected saved address
   * is skipped so it isn't duplicated. `onNext` runs first and reports validation,
   * so nothing is persisted from an invalid form.
   */
  const handleContinue = async () => {
    const validationResult = await onNext();

    // Only an explicit `false` means the parent rejected the step
    if (validationResult === false) return;

    settleUncheckedAddress();

    if (isAuthenticated && data.saveAddress && !selectedAddressId) {
      const response = await addAddress({
        fullName: data.fullName,
        phoneNumber: data.phone,
        addressLine1: data.address,
        city: data.city,
        state: data.province,
        postalCode: data.postalCode,
        country: "Pakistan",
      }).catch(() => null);
      // Best-effort: a rejected or unanswered save must never block checkout
      if (response?.success) toast.success("Address saved to your address book");
    }
  };

  const handleEmailBlur = async () => {
    // Only check if guest wants to create account and email is provided
    if (!isAuthenticated && guestCreateAccount && data.email && !errors.email) {
      setCheckingEmail(true);
      setEmailCheckError("");

      // With no answer, nothing is claimed about the address
      const result = await checkEmailAvailability(data.email).catch(() => null);
      setCheckingEmail(false);

      if (result?.success && result.data && !result.data.available) {
        setEmailCheckError(
          "This email is already registered. Please login or use a different email.",
        );
      }
    }
  };

  return (
    <motion.div
      key="shipping"
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="space-y-5"
    >
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5 flex items-center gap-2">
          <StepIcon d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
          Delivery Address
        </h2>

        {/* Saved addresses (Spec 040 §8) — authenticated customers only */}
        {isAuthenticated && (addressesLoading || addresses.length > 0) && (
          <div className="mb-5">
            <p className="font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-2">
              Saved addresses
            </p>

            {addressesLoading ? (
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-ibd-navy border-t-transparent" />
                <p className="font-body text-xs text-gray-500">Loading your addresses…</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {addresses.map((address) => (
                  <button
                    key={address.id}
                    type="button"
                    onClick={() => applySavedAddress(address)}
                    className={`text-left p-3 rounded-xl border-2 transition-all ${
                      selectedAddressId === address.id
                        ? "border-ibd-navy bg-ibd-navy/5"
                        : "border-gray-200 hover:border-ibd-navy/40"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-body font-bold text-sm text-ibd-dark">
                        {address.fullName}
                      </span>
                      {address.isDefault && (
                        <span className="font-body text-[10px] font-bold uppercase tracking-widest text-ibd-navy bg-ibd-navy/10 px-1.5 py-0.5 rounded-full">
                          Default
                        </span>
                      )}
                    </span>
                    <span className="block font-body text-xs text-gray-500 mt-0.5">
                      {address.addressLine1}, {address.city}
                    </span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedAddressId(null);
                    setUncheckedAddress(null);
                  }}
                  className={`text-left p-3 rounded-xl border-2 border-dashed transition-all ${
                    selectedAddressId === null
                      ? "border-ibd-navy text-ibd-navy"
                      : "border-gray-300 text-gray-500 hover:border-ibd-navy/40"
                  }`}
                >
                  <span className="font-body font-bold text-sm">Use a different address</span>
                </button>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" error={errors.fullName} id="fullName">
            <input
              id="fullName"
              value={data.fullName}
              onChange={(e) => onChange("fullName", e.target.value)}
              placeholder="Ayesha Khan"
              className={inputCls(errors.fullName)}
            />
          </Field>

          <Field label="Phone" error={errors.phone} id="phone">
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={data.phone}
              onChange={(e) => onChange("phone", e.target.value)}
              placeholder="03xx xxxxxxx"
              className={inputCls(errors.phone)}
            />
          </Field>
          <Field
            label="Email"
            error={errors.email || emailCheckError}
            className="sm:col-span-2"
            id="email"
          >
            <div className="relative">
              <input
                id="email"
                type="email"
                value={data.email}
                onChange={(e) => {
                  onChange("email", e.target.value);
                  setEmailCheckError(""); // Clear error on change
                }}
                onBlur={handleEmailBlur}
                placeholder="you@example.com"
                className={inputCls(errors.email || emailCheckError)}
              />
              {checkingEmail && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <svg
                    className="w-4 h-4 animate-spin text-ibd-navy"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                </div>
              )}
            </div>
          </Field>
          {/* Asked before the rest of the address: delivery options and charges depend on it (spec 060) */}
          <Field
            label="Province / Region"
            error={errors.province}
            className="sm:col-span-2"
            id="province"
          >
            <RegionSelect
              id="province"
              province={data.province}
              city={data.city}
              onChange={handleRegion}
              className={inputCls(errors.province)}
              invalid={!!errors.province}
              describedBy="province-note"
            />
            <div id="province-note" className="mt-1.5 space-y-1.5">
              {uncheckedAddress && !region && (
                <p role="status" className="font-body text-xs font-bold text-amber-800">
                  Please select the province for {uncheckedAddress.city}. Delivery charges depend on
                  it.
                </p>
              )}
              {region !== "KARACHI" && (
                <RuralDeliveryNote className="font-body text-xs text-gray-600 leading-relaxed" />
              )}
            </div>
          </Field>
          <Field
            label="Street Address"
            error={errors.address}
            className="sm:col-span-2"
            id="address"
          >
            <input
              id="address"
              value={data.address}
              onChange={(e) => onChange("address", e.target.value)}
              placeholder="House/Flat No., Street, Area"
              className={inputCls(errors.address)}
            />
          </Field>
          <Field label="City" error={errors.city} id="city">
            <input
              id="city"
              value={data.city}
              onChange={(e) => onChange("city", e.target.value)}
              placeholder="City or town"
              // Karachi has its own delivery price, so its name must stay readable; areas go in the street address
              readOnly={region === "KARACHI"}
              className={`${inputCls(errors.city)} read-only:bg-gray-50 read-only:text-gray-600`}
            />
            {region === "KARACHI" && (
              <p className="font-body text-xs text-gray-500 mt-1.5">
                Add your area to the street address.
              </p>
            )}
          </Field>
          <Field label="Postal Code" error={errors.postalCode} id="postalCode">
            <input
              id="postalCode"
              value={data.postalCode}
              onChange={(e) => onChange("postalCode", e.target.value)}
              placeholder="75600"
              className={inputCls(errors.postalCode)}
            />
          </Field>
        </div>

        {/* Honeypot - invisible to users, visible to bots */}
        <div
          style={{
            position: "absolute",
            left: "-9999px",
            opacity: 0,
            pointerEvents: "none",
          }}
          aria-hidden="true"
        >
          <label htmlFor="website_url">Website</label>
          <input
            type="text"
            name="website_url"
            id="website_url"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {isAuthenticated && (
          <label className="flex items-center gap-2.5 mt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={data.saveAddress}
              onChange={(e) => onChange("saveAddress", e.target.checked)}
              className="peer sr-only"
            />
            <div
              aria-hidden="true"
              className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ibd-navy ${
                data.saveAddress ? "bg-ibd-navy border-ibd-navy" : "border-gray-300"
              }`}
            >
              {data.saveAddress && (
                <svg
                  className="w-2.5 h-2.5 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              )}
            </div>
            <span className="font-body text-sm text-gray-600">Save address to my profile</span>
          </label>
        )}
      </div>

      {/* Billing Address Section */}
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          Billing Address
        </h2>

        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={!useSeparateBilling}
            onChange={(e) => setUseSeparateBilling(!e.target.checked)}
            className="peer sr-only"
          />
          <div
            aria-hidden="true"
            className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ibd-navy ${
              !useSeparateBilling ? "bg-ibd-navy border-ibd-navy" : "border-gray-300"
            }`}
          >
            {!useSeparateBilling && (
              <svg
                className="w-2.5 h-2.5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            )}
          </div>
          <span className="font-body text-sm text-gray-700">Billing address same as shipping</span>
        </label>

        <AnimatePresence>
          {useSeparateBilling && billingData && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4 space-y-4 overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Full Name" error={billingErrors.fullName} id="billing-fullName">
                  <input
                    id="billing-fullName"
                    value={billingData.fullName}
                    onChange={(e) => onBillingChange("fullName", e.target.value)}
                    placeholder="Ayesha Khan"
                    className={inputCls(billingErrors.fullName)}
                  />
                </Field>

                <Field label="Email" error={billingErrors.email} id="billing-email">
                  <input
                    id="billing-email"
                    type="email"
                    value={billingData.email}
                    onChange={(e) => onBillingChange("email", e.target.value)}
                    placeholder="you@example.com"
                    className={inputCls(billingErrors.email)}
                  />
                </Field>

                <Field label="Phone" error={billingErrors.phone} id="billing-phone">
                  <input
                    id="billing-phone"
                    type="tel"
                    value={billingData.phone}
                    onChange={(e) => onBillingChange("phone", e.target.value)}
                    placeholder="+92 300 000 0000"
                    className={inputCls(billingErrors.phone)}
                  />
                </Field>

                <Field label="Postal Code" error={billingErrors.postalCode} id="billing-postalCode">
                  <input
                    id="billing-postalCode"
                    value={billingData.postalCode}
                    onChange={(e) => onBillingChange("postalCode", e.target.value)}
                    placeholder="75600"
                    className={inputCls(billingErrors.postalCode)}
                  />
                </Field>

                <Field
                  label="Street Address"
                  error={billingErrors.address}
                  className="sm:col-span-2"
                  id="billing-address"
                >
                  <input
                    id="billing-address"
                    value={billingData.address}
                    onChange={(e) => onBillingChange("address", e.target.value)}
                    placeholder="House/Flat No., Street, Area"
                    className={inputCls(billingErrors.address)}
                  />
                </Field>

                <Field label="City" error={billingErrors.city} id="billing-city">
                  <input
                    id="billing-city"
                    value={billingData.city}
                    onChange={(e) => onBillingChange("city", e.target.value)}
                    placeholder="City or town"
                    className={inputCls(billingErrors.city)}
                  />
                </Field>

                <Field label="Province" error={billingErrors.province} id="billing-province">
                  <RegionSelect
                    id="billing-province"
                    province={billingData.province}
                    city={billingData.city}
                    onChange={({ province, city }) => {
                      onBillingChange("province", province);
                      onBillingChange("city", city);
                    }}
                    className={inputCls(billingErrors.province)}
                    invalid={!!billingErrors.province}
                  />
                </Field>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex justify-end">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleContinue}
          disabled={isValidating}
          className="px-8 py-3 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-navy/90 transition-all disabled:opacity-70 flex items-center gap-2"
        >
          {isValidating ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Validating...
            </>
          ) : (
            <>
              Continue to Payment
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                />
              </svg>
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
