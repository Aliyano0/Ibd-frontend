"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "motion/react";
import { useCartStore } from "@/store/useCartStore";
import { useUserStore } from "@/store/userStore";
import { placeOrder } from "@/app/actions/orders";
import { validatePromoCode } from "@/app/actions/promoCode";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { fetchCSRFToken } from "@/lib/csrf";
import { normalizePhone } from "@/lib/validators/checkout";
import type { CreateOrderData, PromoCodeValidationResult, ShippingMethod } from "@/types/api";
import Toast from "@/components/Toast";

// ── Types ──────────────────────────────────────────────────────
type Step = "shipping" | "payment" | "review";

interface ShippingForm {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  saveAddress: boolean;
}

interface PaymentForm {
  method: "cod";
  // Removed card and mobile wallet fields - only COD supported for now
}

// ── Constants ─────────────────────────────────────────────────
const PROVINCES = [
  "Sindh", "Punjab", "Khyber Pakhtunkhwa", "Balochistan",
  "Islamabad Capital Territory", "Azad Kashmir", "Gilgit-Baltistan",
];

const STEPS: { id: Step; label: string; num: number }[] = [
  { id: "shipping", label: "Shipping",  num: 1 },
  { id: "payment",  label: "Payment",   num: 2 },
  { id: "review",   label: "Review",    num: 3 },
];

// ── Shared styles ─────────────────────────────────────────────
const inputCls = (err?: string) =>
  `w-full px-4 py-2.5 border rounded-xl font-jaldi text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all bg-white ${
    err
      ? "border-red-300 focus:ring-red-200 focus:border-red-400"
      : "border-gray-200 focus:ring-ibd-navy/20 focus:border-ibd-navy"
  }`;
const labelCls = "block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5";
const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28, ease: "easeOut" as const } },
  exit:   { opacity: 0, y: -10, transition: { duration: 0.18 } },
};

// ─────────────────────────────────────────────────────────────
export default function CheckoutClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const { items, subtotal, clearCart, isHydrated, promoValidation, setPromoValidation, clearPromoValidation } = useCartStore();
  const { profile, orders } = useUserStore();

  const [step, setStep]               = useState<Step>("shipping");
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [shippingMethodsLoading, setShippingMethodsLoading] = useState(true);
  const [shippingId, setShippingId]   = useState<string>("");
  const [promoInput, setPromoInput]   = useState("");
  const [promoError, setPromoError]   = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [placing, setPlacing]         = useState(false);
  const [placed, setPlaced]           = useState(false);
  const [orderId, setOrderId]         = useState("");
  const [showToast, setShowToast]     = useState(false);
  const [toastMsg, setToastMsg]       = useState("");
  const [csrfToken, setCSRFToken]     = useState<string | null>(null);

  // Guest checkout state
  const [honeypot, setHoneypot]       = useState("");
  const [createAccount, setCreateAccount] = useState(false);
  const [password, setPassword]       = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Pre-fill from profile
  const [shipping, setShipping] = useState<ShippingForm>({
    fullName: profile?.name ?? "",
    email:    profile?.email ?? "",
    phone:    profile?.phone ?? "",
    address:  profile?.address ?? "",
    city:     profile?.city ?? "",
    province: "Sindh",
    postalCode: "",
    saveAddress: true,
  });

  const [payment, setPayment] = useState<PaymentForm>({
    method: "cod",
  });

  const [shippingErrors, setShippingErrors] = useState<Partial<Record<keyof ShippingForm, string>>>({});
  const [apiError, setApiError] = useState("");

  // Redirect if cart is empty (after hydration)
  useEffect(() => {
    if (isHydrated && items.length === 0 && !placed) {
      router.push("/cart");
    }
  }, [isHydrated, items, placed, router]);

  // Fetch CSRF token for guest checkout
  useEffect(() => {
    if (!isAuthenticated && isHydrated) {
      fetchCSRFToken().then((token) => {
        if (token) {
          // setCSRFToken(token); // COMMENTED: API changed to return {token, signature}
          console.log('[Checkout] CSRF token fetched for guest checkout');
        } else {
          console.warn('[Checkout] Failed to fetch CSRF token');
        }
      });
    }
  }, [isAuthenticated, isHydrated]);

  // Fetch shipping methods
  useEffect(() => {
    const loadShippingMethods = async () => {
      setShippingMethodsLoading(true);
      try {
        const response = await getShippingMethods();
        if (response.success && response.data) {
          const methods = response.data.shippingMethods;
          setShippingMethods(methods);

          // Set first shipping method as default
          if (methods.length > 0 && !shippingId) {
            setShippingId(methods[0].id);
          }

          console.log('[Checkout] Shipping methods loaded:', methods.length);
        } else {
          console.error('[Checkout] Failed to load shipping methods:', response.message);
          triggerToast('Failed to load shipping options');
        }
      } catch (error) {
        console.error('[Checkout] Error loading shipping methods:', error);
      } finally {
        setShippingMethodsLoading(false);
      }
    };

    if (isHydrated) {
      loadShippingMethods();
    }
  }, [isHydrated]);

  // ── Derived totals ─────────────────────────────────────────
  const selectedShippingMethod = shippingMethods.find((m) => m.id === shippingId);
  const shippingCost = selectedShippingMethod?.baseCost ?? 0;
  const discount = promoValidation?.valid ? (promoValidation.discountAmount ?? 0) : 0;
  const total = subtotal() + shippingCost - discount;

  // ── Toast helper ──────────────────────────────────────────
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2800);
  };

  // ── Validation ────────────────────────────────────────────
  const validateShipping = () => {
    const e: Partial<Record<keyof ShippingForm, string>> = {};

    // Full Name validation
    if (!shipping.fullName.trim()) {
      e.fullName = "Full name is required";
    } else if (shipping.fullName.trim().length < 3) {
      e.fullName = "Name must be at least 3 characters";
    }

    // Email validation
    if (!shipping.email.trim()) {
      e.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email)) {
      e.email = "Please enter a valid email address";
    }

    // Phone validation
    if (!shipping.phone.trim()) {
      e.phone = "Phone number is required";
    } else if (!/^(\+92|0)?[0-9]{10,11}$/.test(shipping.phone.replace(/[\s-]/g, ''))) {
      e.phone = "Please enter a valid Pakistani phone number";
    }

    // Address validation
    if (!shipping.address.trim()) {
      e.address = "Street address is required";
    } else if (shipping.address.trim().length < 10) {
      e.address = "Please provide a complete address";
    }

    // City validation
    if (!shipping.city.trim()) {
      e.city = "City is required";
    } else if (shipping.city.trim().length < 2) {
      e.city = "Please enter a valid city name";
    }

    // Postal code validation
    if (!shipping.postalCode.trim()) {
      e.postalCode = "Postal code is required";
    } else if (!/^[0-9]{5}$/.test(shipping.postalCode.trim())) {
      e.postalCode = "Please enter a valid 5-digit postal code";
    }

    setShippingErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleShippingNext = () => {
    if (validateShipping()) {
      setStep("payment");
      setApiError(""); // Clear any previous errors
    }
  };

  const handlePaymentNext = () => {
    // COD doesn't need validation, just move to review
    setStep("review");
    setApiError("");
  };

  // ── Place order ───────────────────────────────────────────
  const handlePlaceOrder = async () => {
    console.log('[Checkout] Place order clicked');
    setPlacing(true);
    setApiError("");

    // Honeypot check (first line of defense)
    if (honeypot) {
      console.warn('[Security] Honeypot triggered');
      setApiError('Unable to process order. Please try again.');
      setPlacing(false);
      return;
    }

    // Password validation for account creation
    if (!isAuthenticated && createAccount) {
      if (!password || password.length < 8) {
        setPasswordError('Password must be at least 8 characters');
        setPlacing(false);
        return;
      }
    }

    try {
      // Normalize phone number to E.164 format
      const normalizedPhone = normalizePhone(shipping.phone);

      // Prepare order data for backend
      const orderData: CreateOrderData = {
        shippingAddress: {
          fullName: shipping.fullName,
          phoneNumber: normalizedPhone,
          addressLine1: shipping.address,
          addressLine2: "",
          city: shipping.city,
          state: shipping.province,
          postalCode: shipping.postalCode,
          country: "Pakistan",
        },
        billingAddress: {
          fullName: shipping.fullName,
          phoneNumber: normalizedPhone,
          addressLine1: shipping.address,
          addressLine2: "",
          city: shipping.city,
          state: shipping.province,
          postalCode: shipping.postalCode,
          country: "Pakistan",
        },
        paymentMethod: "COD",
        notes: `Shipping: ${selectedShippingMethod?.name ?? 'Standard'}`,
        sameAsShipping: true,
        _honeypot: honeypot,

        // Promo code and validation fields
        promoCode: promoValidation?.valid ? promoValidation.code : undefined,
        shippingMethodId: shippingId,
        expectedTotal: total,

        // Guest-specific fields
        ...(!isAuthenticated && {
          guestEmail: shipping.email,
          guestPhone: normalizedPhone,
          guestFullName: shipping.fullName,
          items: items.map(item => ({
            productId: item.id,
            quantity: item.quantity
          })),
          createAccount,
          password: createAccount ? password : undefined
        })
      };

      console.log('[Checkout] Calling placeOrder API with data:', orderData);
      const response = await placeOrder(orderData, !isAuthenticated ? csrfToken : undefined);
      console.log('[Checkout] API response:', response);

      if (response.success && response.data) {
        console.log('[Checkout] Order placed successfully:', response.data.id);
        setOrderId(response.data.orderNumber); // Use orderNumber for tracking, not id
        clearCart();
        setPlaced(true);
      } else {
        console.error('[Checkout] Order failed:', response.message);

        // Handle specific error types
        const errorCode = response.error?.code;

        if (errorCode === 'PRICE_MISMATCH' || response.message?.toLowerCase().includes('price mismatch')) {
          setApiError(
            "The order total has changed. This may be due to price updates or promo code changes. " +
            "Please review your order and try again."
          );
          // Clear promo validation to force re-validation
          clearPromoValidation();
        } else if (errorCode === 'INSUFFICIENT_STOCK' || response.message?.toLowerCase().includes('stock')) {
          setApiError(
            "One or more items in your cart are no longer available in the requested quantity. " +
            "Please review your cart and try again."
          );
        } else if (errorCode === 'CSRF_TOKEN_INVALID' || response.message?.toLowerCase().includes('csrf')) {
          setApiError(
            "Your session has expired. Please refresh the page and try again."
          );
          // Refetch CSRF token
          if (!isAuthenticated) {
            // fetchCSRFToken().then(token => setCSRFToken(token)); // COMMENTED: API changed
          }
        } else {
          setApiError(response.message || "Failed to place order. Please try again.");
        }

        setPlacing(false);
      }
    } catch (error: any) {
      console.error("[Checkout] Order placement error:", error);
      setApiError(error.message || "An error occurred while placing your order.");
      setPlacing(false);
    }
  };

  // ── Promo ─────────────────────────────────────────────────
  const applyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;

    setPromoLoading(true);
    setPromoError("");

    try {
      const response = await validatePromoCode({
        code,
        subtotal: subtotal(),
      });

      if (response.success && response.data?.valid) {
        setPromoValidation(response.data);
        setPromoInput("");
        const discountInfo = response.data.discountType === 'PERCENTAGE'
          ? `${response.data.discountValue}% off`
          : `Rs. ${response.data.discountAmount?.toLocaleString()} off`;
        triggerToast(`Promo code ${code} applied! ${discountInfo}`);
      } else {
        setPromoError(response.data?.message || response.message || "Invalid promo code");
      }
    } catch (error: any) {
      console.error('[Checkout] Promo validation error:', error);
      setPromoError("Failed to validate promo code. Please try again.");
    } finally {
      setPromoLoading(false);
    }
  };

  const removePromo = () => {
    clearPromoValidation();
    setPromoError("");
    triggerToast("Promo code removed");
  };

  // ── Order success screen ──────────────────────────────────
  if (placed) {
    return <OrderSuccess orderId={orderId} total={`Rs. ${total.toLocaleString()}`} email={shipping.email} isAuthenticated={isAuthenticated} />;
  }

  if (!isHydrated) return null;

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* ── Banner ── */}
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <nav className="flex items-center gap-2 font-jaldi text-xs text-white/60 mb-4">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/cart" className="hover:text-white transition-colors">Cart</Link>
            <span>/</span>
            <span className="text-white">Checkout</span>
          </nav>
          <h1 className="font-jacquesShadow text-white text-3xl md:text-4xl tracking-widest uppercase mb-5">
            Checkout
          </h1>

          {/* Step indicator */}
          <div className="flex items-center gap-0">
            {STEPS.map((s, i) => {
              const isActive   = s.id === step;
              const isDone     = STEPS.findIndex((x) => x.id === step) > i;
              return (
                <div key={s.id} className="flex items-center">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center font-jaldi font-bold text-xs transition-all duration-300 ${
                      isDone   ? "bg-green-400 text-white" :
                      isActive ? "bg-white text-ibd-navy" :
                                 "bg-white/20 text-white/60"
                    }`}>
                      {isDone
                        ? <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                        : s.num}
                    </div>
                    <span className={`font-jaldi text-xs font-bold hidden sm:block ${isActive ? "text-white" : "text-white/50"}`}>
                      {s.label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`w-12 sm:w-20 h-0.5 mx-3 rounded-full transition-all duration-300 ${isDone ? "bg-green-400" : "bg-white/20"}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="max-w-300 mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">

          {/* ── Left: Steps ── */}
          <div>
            <AnimatePresence mode="wait">

              {/* ── Step 1: Shipping ── */}
              {step === "shipping" && (
                <motion.div key="shipping" variants={fadeUp} initial="hidden" animate="visible" exit="exit" className="space-y-5">
                  {/* Delivery address */}
                  <div className={sectionCls}>
                    <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5 flex items-center gap-2">
                      <StepIcon d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                      Delivery Address
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Full Name" error={shippingErrors.fullName}>
                        <input value={shipping.fullName} onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })} placeholder="Ayesha Khan" className={inputCls(shippingErrors.fullName)} />
                      </Field>
                      <Field label="Email" error={shippingErrors.email}>
                        <input type="email" value={shipping.email} onChange={(e) => setShipping({ ...shipping, email: e.target.value })} placeholder="you@example.com" className={inputCls(shippingErrors.email)} />
                      </Field>
                      <Field label="Phone" error={shippingErrors.phone}>
                        <input type="tel" value={shipping.phone} onChange={(e) => setShipping({ ...shipping, phone: e.target.value })} placeholder="+92 300 000 0000" className={inputCls(shippingErrors.phone)} />
                      </Field>
                      <Field label="Postal Code" error={shippingErrors.postalCode}>
                        <input value={shipping.postalCode} onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })} placeholder="75600" className={inputCls(shippingErrors.postalCode)} />
                      </Field>
                      <Field label="Street Address" error={shippingErrors.address} className="sm:col-span-2">
                        <input value={shipping.address} onChange={(e) => setShipping({ ...shipping, address: e.target.value })} placeholder="House/Flat No., Street, Area" className={inputCls(shippingErrors.address)} />
                      </Field>
                      <Field label="City" error={shippingErrors.city}>
                        <input value={shipping.city} onChange={(e) => setShipping({ ...shipping, city: e.target.value })} placeholder="Karachi" className={inputCls(shippingErrors.city)} />
                      </Field>
                      <Field label="Province">
                        <select value={shipping.province} onChange={(e) => setShipping({ ...shipping, province: e.target.value })} className={inputCls()}>
                          {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                        </select>
                      </Field>
                    </div>
                    {/* Honeypot - invisible to users, visible to bots */}
                    <div
                      style={{
                        position: 'absolute',
                        left: '-9999px',
                        opacity: 0,
                        pointerEvents: 'none'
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
                        <div onClick={() => setShipping({ ...shipping, saveAddress: !shipping.saveAddress })}
                          className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all cursor-pointer ${shipping.saveAddress ? "bg-ibd-navy border-ibd-navy" : "border-gray-300"}`}>
                          {shipping.saveAddress && <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>}
                        </div>
                        <span className="font-jaldi text-sm text-gray-600">Save address to my profile</span>
                      </label>
                    )}
                  </div>

                  {/* Shipping method */}
                  <div className={sectionCls}>
                    <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
                      <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                      Shipping Method
                    </h2>
                    {shippingMethodsLoading ? (
                      <div className="text-center py-8 text-gray-400 font-jaldi">Loading shipping options...</div>
                    ) : shippingMethods.length === 0 ? (
                      <div className="text-center py-8 text-red-500 font-jaldi">No shipping methods available</div>
                    ) : (
                      <div className="space-y-2.5">
                        {shippingMethods.map((opt) => (
                          <label key={opt.id} onClick={() => setShippingId(opt.id)}
                            className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${shippingId === opt.id ? "border-ibd-navy bg-ibd-navy/5" : "border-gray-100 hover:border-gray-200"}`}>
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${shippingId === opt.id ? "border-ibd-navy" : "border-gray-300"}`}>
                              {shippingId === opt.id && <div className="w-2 h-2 rounded-full bg-ibd-navy" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="font-jaldi font-bold text-sm text-ibd-dark">{opt.name}</span>
                                <span className="font-jaldi font-bold text-sm text-ibd-navy">{opt.baseCost === 0 ? "Free" : `Rs. ${opt.baseCost.toLocaleString()}`}</span>
                              </div>
                              <span className="font-jaldi text-xs text-gray-400">{opt.duration}</span>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <motion.button whileTap={{ scale: 0.97 }} onClick={handleShippingNext}
                      className="btn-primary flex items-center gap-2">
                      Continue to Payment
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* ── Step 2: Payment ── */}
              {step === "payment" && (
                <motion.div key="payment" variants={fadeUp} initial="hidden" animate="visible" exit="exit" className="space-y-5">
                  <div className={sectionCls}>
                    <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5 flex items-center gap-2">
                      <StepIcon d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
                      Payment Method
                    </h2>

                    {/* Payment method - COD only */}
                    <div className="p-5 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
                      <svg className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                      </svg>
                      <div>
                        <p className="font-jaldi font-bold text-sm text-amber-800">Cash on Delivery</p>
                        <p className="font-jaldi text-sm text-amber-700 mt-1">Pay in cash when your order arrives. Please have the exact amount ready — <span className="font-bold">Rs. {total.toLocaleString()}</span>.</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <button onClick={() => setStep("shipping")} className="flex items-center gap-2 font-jaldi text-sm text-ibd-navy hover:text-ibd-dark transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
                      Back to Shipping
                    </button>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={handlePaymentNext}
                      className="btn-primary flex items-center gap-2">
                      Review Order
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* ── Step 3: Review ── */}
              {step === "review" && (
                <motion.div key="review" variants={fadeUp} initial="hidden" animate="visible" exit="exit" className="space-y-5">
                  {/* API Error */}
                  <AnimatePresence>
                    {apiError && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl"
                      >
                        <svg className="w-4 h-4 text-red-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                        <p className="font-jaldi text-sm text-red-700">{apiError}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Shipping summary */}
                  <div className={sectionCls}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark flex items-center gap-2">
                        <StepIcon d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                        Shipping Details
                      </h2>
                      <button onClick={() => setStep("shipping")} className="font-jaldi text-xs text-ibd-navy hover:underline">Edit</button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                      {[
                        ["Name",     shipping.fullName],
                        ["Email",    shipping.email],
                        ["Phone",    shipping.phone],
                        ["City",     `${shipping.city}, ${shipping.province}`],
                        ["Address",  shipping.address],
                        ["Method",   selectedShippingMethod?.name ?? ""],
                      ].map(([k, v]) => (
                        <div key={k} className={k === "Address" || k === "Method" ? "col-span-2" : ""}>
                          <p className="font-jaldi font-bold text-xs text-gray-400 uppercase tracking-wider">{k}</p>
                          <p className="font-jaldi text-sm text-ibd-dark">{v}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payment summary */}
                  <div className={sectionCls}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark flex items-center gap-2">
                        <StepIcon d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
                        Payment
                      </h2>
                      <button onClick={() => setStep("payment")} className="font-jaldi text-xs text-ibd-navy hover:underline">Edit</button>
                    </div>
                    <p className="font-jaldi text-sm text-ibd-dark">
                      Cash on Delivery
                    </p>
                  </div>

                  {/* Guest account creation */}
                  {!isAuthenticated && (
                    <div className={sectionCls}>
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={createAccount}
                          onChange={(e) => setCreateAccount(e.target.checked)}
                          className="mt-1"
                        />
                        <div>
                          <span className="font-jaldi font-bold text-sm text-ibd-dark">
                            Create an account for faster checkout next time
                          </span>
                          <p className="font-jaldi text-xs text-gray-500 mt-1">
                            Track your order and save your details. You'll just need to set a password.
                          </p>
                        </div>
                      </label>

                      <AnimatePresence>
                        {createAccount && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4"
                          >
                            <Field label="Password" error={passwordError}>
                              <input
                                type="password"
                                value={password}
                                onChange={(e) => {
                                  setPassword(e.target.value);
                                  setPasswordError('');
                                }}
                                placeholder="Minimum 8 characters"
                                className={inputCls(passwordError)}
                              />
                            </Field>
                            {password && (
                              <p className="font-jaldi text-xs text-gray-500 mt-1">
                                Password strength: {getPasswordStrength(password)}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* Items */}
                  <div className={sectionCls}>
                    <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
                      <StepIcon d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                      Order Items ({items.length})
                    </h2>
                    <div className="space-y-3">
                      {items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-50 shrink-0">
                            <Image src={item.image} alt={item.name} fill className="object-cover" sizes="48px" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-jaldi font-bold text-sm text-ibd-dark truncate">{item.name}</p>
                            <p className="font-jaldi text-xs text-gray-400">Qty: {item.quantity}</p>
                          </div>
                          <span className="font-jaldi font-bold text-sm text-ibd-navy shrink-0">
                            Rs. {(item.priceValue * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <button onClick={() => setStep("payment")} className="flex items-center gap-2 font-jaldi text-sm text-ibd-navy hover:text-ibd-dark transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
                      Back to Payment
                    </button>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={handlePlaceOrder} disabled={placing}
                      className="btn-primary flex items-center gap-2 disabled:opacity-70">
                      {placing
                        ? <><SpinnerIcon className="w-4 h-4 animate-spin" /> Placing Order…</>
                        : <><svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Place Order</>}
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Right: Order summary ── */}
          <div className="space-y-4 lg:sticky lg:top-6">
            {/* Items */}
            <div className={sectionCls}>
              <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4">
                Order Summary <span className="text-gray-400 font-normal normal-case">({items.length} items)</span>
              </h3>
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-gray-50 shrink-0 ring-1 ring-gray-100">
                      <Image src={item.image} alt={item.name} fill className="object-cover" sizes="44px" />
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-ibd-navy text-white font-jaldi font-bold text-xs rounded-full flex items-center justify-center">
                        {item.quantity}
                      </span>
                    </div>
                    <p className="flex-1 font-jaldi text-sm text-ibd-dark truncate">{item.name}</p>
                    <p className="font-jaldi font-bold text-sm text-ibd-navy shrink-0">
                      Rs. {(item.priceValue * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Promo */}
            <div className={sectionCls}>
              <h3 className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-3">Promo Code</h3>
              {promoValidation?.valid ? (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                    <span className="font-jaldi font-bold text-sm text-green-700">
                      {promoValidation.code} — {promoValidation.discountType === 'PERCENTAGE'
                        ? `${promoValidation.discountValue}% off`
                        : `Rs. ${promoValidation.discountAmount?.toLocaleString()} off`}
                    </span>
                  </div>
                  <button onClick={removePromo} className="text-green-600 hover:text-green-800">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </motion.div>
              ) : (
                <div className="flex gap-2">
                  <input type="text" value={promoInput}
                    onChange={(e) => { setPromoInput(e.target.value); setPromoError(""); }}
                    onKeyDown={(e) => e.key === "Enter" && applyPromo()}
                    placeholder="Enter code" className={inputCls(promoError || undefined)} />
                  <button onClick={applyPromo} disabled={promoLoading || !promoInput.trim()}
                    className="px-4 py-2.5 bg-ibd-navy text-white font-jaldi font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50">
                    {promoLoading ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : "Apply"}
                  </button>
                </div>
              )}
              {promoError && <p className="font-jaldi text-xs text-red-500 mt-1.5">{promoError}</p>}
            </div>

            {/* Totals */}
            <div className={sectionCls}>
              <div className="space-y-2.5">
                <Row label="Subtotal" value={`Rs. ${subtotal().toLocaleString()}`} />
                <Row label={`Shipping (${selectedShippingMethod?.name ?? 'Standard'})`}
                  value={shippingCost === 0 ? "Free" : `Rs. ${shippingCost.toLocaleString()}`} />
                {discount > 0 && promoValidation?.code && (
                  <Row label={`Discount (${promoValidation.code})`} value={`−Rs. ${discount.toLocaleString()}`} green />
                )}
                <div className="border-t border-gray-100 pt-2.5 mt-1">
                  <Row label="Total" value={`Rs. ${total.toLocaleString()}`} bold />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Toast message={toastMsg} show={showToast} />
    </div>
  );
}

// ── Order Success ─────────────────────────────────────────────
function OrderSuccess({ orderId, total, email, isAuthenticated }: { orderId: string; total: string; email: string; isAuthenticated: boolean }) {
  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-6 py-16">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="bg-white rounded-3xl border border-gray-100 shadow-xl max-w-md w-full p-10 text-center"
      >
        {/* Checkmark */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </motion.div>

        <h1 className="font-jacquesShadow text-ibd-dark text-2xl uppercase tracking-widest mb-2">
          Order Placed!
        </h1>
        <p className="font-jaldi text-gray-500 text-sm mb-6">
          Thank you for your order. A confirmation has been sent to <span className="font-bold text-ibd-dark">{email}</span>.
        </p>

        <div className="bg-ibd-cream rounded-2xl p-5 mb-6 space-y-2 text-left">
          <Row label="Order ID" value={orderId} />
          <Row label="Total Paid" value={total} />
          <Row label="Status" value="Processing" />
        </div>

        <div className="flex flex-col gap-3">
          <Link href={isAuthenticated ? "/user" : "/track-order"} className="btn-primary text-center">
            Track Your Order
          </Link>
          <Link href="/products" className="font-jaldi text-sm text-ibd-navy hover:underline">
            Continue Shopping
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

// ── Small helpers ─────────────────────────────────────────────
function getPasswordStrength(pwd: string): string {
  if (pwd.length < 8) return "Too short";
  if (pwd.length < 10) return "Weak";
  if (pwd.length < 12 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) return "Good";
  if (pwd.length >= 12 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && /[!@#$%^&*]/.test(pwd)) return "Strong";
  return "Fair";
}

function Field({ label, children, error, className = "" }: {
  label: string; children: React.ReactNode; error?: string; className?: string;
}) {
  return (
    <div className={className}>
      <label className={labelCls}>{label}</label>
      {children}
      {error && <p className="font-jaldi text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

function Row({ label, value, bold, green }: { label: string; value: string; bold?: boolean; green?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={`font-jaldi text-sm ${bold ? "font-bold text-ibd-dark text-base" : "text-gray-500"}`}>{label}</span>
      <span className={`font-jaldi text-sm ${bold ? "font-bold text-ibd-dark text-base" : ""} ${green ? "text-green-600 font-bold" : ""}`}>{value}</span>
    </div>
  );
}

function StepIcon({ d }: { d: string }) {
  return (
    <svg className="w-4 h-4 text-ibd-navy shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

function SpinnerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}