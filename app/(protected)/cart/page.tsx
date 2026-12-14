"use client";

import { PageSkeleton, Skeleton, SkeletonCard } from "@/components/ui/skeleton";
import { useState, useEffect, useMemo } from "react";

import { formatRs } from "@/lib/shipping";
import { STANDARD_DELIVERY_DAYS } from "@/lib/business";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { useSession } from "next-auth/react";
import { useCartStore, type CartItem, type CartKit } from "@/store/useCartStore";
import { useLinesNeedingOption } from "@/hooks/useLinesNeedingOption";
import { cartLineKey } from "@/lib/cartLines";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import {
  removeFromCart as removeFromCartAPI,
  removeCartKit,
  updateCartItem,
  updateCartKit,
} from "@/app/actions/cart";
import { cartKitKey, kitProblem } from "@/lib/cartKits";
import { kitPath } from "@/lib/kitDisplay";
import { FreeShippingProgress } from "@/app/(protected)/checkout/components/FreeShippingProgress";
import { SavedCheckoutLink } from "@/app/(protected)/checkout/components/SavedCheckoutLink";
import { features } from "@/lib/features";
import type { ShippingMethod } from "@/types/api";
import type { QuoteLine, QuoteUnavailable } from "@/types/quote";
import type { QuoteKit } from "@/types/kits";
import { useCartPricing } from "@/hooks/useCartPricing";
import { promoOffText } from "@/lib/basketQuote";
import {
  LineDealNote,
  LineUnavailableNote,
  PricingFailedBanner,
  PromoBeatenNote,
  SpendHintNote,
} from "@/components/cart/PricingNotices";
import { toast } from "sonner";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import GiftWrapOption from "@/components/product/GiftWrapOption";
import { cleanGiftMessage } from "@/lib/giftWrap";

// ─── Animation variants ───────────────────────────────────────
const listItem = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, delay: i * 0.06, ease: "easeOut" as const },
  }),
  exit: { opacity: 0, x: -40, transition: { duration: 0.25, ease: "easeIn" as const } },
};

const fadeIn = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
};

export default function CartPage() {
  const { items, kits, isHydrated } = useCartStore();

  if (!isHydrated) return <CartSkeleton />;
  if (items.length === 0 && kits.length === 0) return <EmptyCart />;
  return <CartContent />;
}

// ─── Main cart content ────────────────────────────────────────
function CartContent() {
  const { items, kits } = useCartStore();
  const totalUnits = useCartStore((state) => state.totalItems());
  const needsOptionFor = useLinesNeedingOption(items);
  const choiceMissing = items.some(needsOptionFor);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [shippingMethodsLoading, setShippingMethodsLoading] = useState(true);
  const [shippingId, setShippingId] = useState<string>("");
  /** Delivery is priced by region (spec 060): it is worked out at checkout, where the province is asked */
  const [regionalDelivery, setRegionalDelivery] = useState(false);
  const [promoInput, setPromoInput] = useState("");

  // Fetch shipping methods on mount
  useEffect(() => {
    const loadShippingMethods = async () => {
      setShippingMethodsLoading(true);
      try {
        const response = await getShippingMethods();
        if (response.success && response.data) {
          const methods = response.data.shippingMethods;
          setShippingMethods(methods);
          setRegionalDelivery(response.data.regionalDelivery === true);

          // Set first method as default
          if (methods.length > 0) {
            setShippingId((chosen) => chosen || methods[0].id);
          }
        }
      } catch (error) {
        console.error("[Cart] Error loading shipping methods:", error);
      } finally {
        setShippingMethodsLoading(false);
      }
    };

    loadShippingMethods();
  }, []);

  const selectedShippingMethod = regionalDelivery
    ? undefined
    : shippingMethods.find((m) => m.id === shippingId);

  // Prices come from the server's quote (spec 054 FE 4b). If it fails these are the regular prices, with a retry.
  // (Wait for the delivery methods first, so the first quote already carries the chosen one.)
  const pricing = useCartPricing({
    shippingMethod: selectedShippingMethod,
    deliveryPending: regionalDelivery,
    enabled: !shippingMethodsLoading,
  });
  const { view, quote } = pricing;

  // Delivery follows the goods after item prices (sales, quantity deals): the same figure the order uses
  const currentSubtotal = view.subtotal;
  const shippingCost = view.shippingCost;

  // Calculate free shipping progress
  const freeShippingProgress = useMemo(() => {
    if (!selectedShippingMethod?.freeShippingThreshold) return null;

    const threshold = selectedShippingMethod.freeShippingThreshold;
    const remaining = threshold - currentSubtotal;
    const isEligible = currentSubtotal >= threshold;
    const percentage = Math.min((currentSubtotal / threshold) * 100, 100);

    return { threshold, remaining: Math.max(remaining, 0), isEligible, percentage };
  }, [selectedShippingMethod, currentSubtotal]);

  const total = view.total;
  const { giftWrapTotal } = view;
  const promo = quote?.promo;
  // What the kits save against their parts bought one by one (the server's figure per kit line)
  const kitSaving = quote?.kits.reduce((sum, k) => sum + (k.saving ?? 0), 0) ?? 0;

  const applyPromo = () => {
    if (!promoInput.trim()) return;
    pricing.applyPromo(promoInput);
  };

  const removePromo = () => {
    pricing.removePromo();
    setPromoInput("");
  };

  return (
    <motion.div
      variants={fadeIn}
      initial="hidden"
      animate="visible"
      className="min-h-screen bg-ibd-cream"
    >
      {/* ── Page header ── */}
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 [&_a]:tap-link text-white/60 font-body text-xs mb-3"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-white">Cart</span>
          </nav>
          <h1 className="font-heading text-white text-3xl md:text-4xl">Your Cart</h1>
          <p className="font-body text-white/70 mt-1 text-sm">
            {totalUnits} item
            {totalUnits !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="max-w-300 mx-auto px-6 py-10">
        {pricing.status === "error" && (
          <div className="mb-6">
            <PricingFailedBanner
              status={pricing.status}
              error={pricing.error}
              onRetry={pricing.retry}
            />
          </div>
        )}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* ── Left: Cart items ── */}
          <div className="flex-1 min-w-0 space-y-4">
            {/* Column headers */}
            <div className="hidden md:grid grid-cols-[minmax(0,1fr)_5.5rem_8rem_6.5rem_2.5rem] gap-4 px-4 pb-2 border-b border-gray-200">
              {["Product", "Price", "Quantity", "Total", ""].map((h) => (
                <span
                  key={h}
                  className="font-body font-bold text-xs uppercase tracking-widest text-gray-400"
                >
                  {h}
                </span>
              ))}
            </div>

            {/* Items */}
            <AnimatePresence initial={false}>
              {items.map((item, i) => (
                <CartItemRow
                  key={cartLineKey(item)}
                  item={item}
                  index={i}
                  needsOption={needsOptionFor(item)}
                  priced={pricing.lineFor(item)}
                  unavailable={pricing.unavailableFor(item)}
                />
              ))}
              {kits.map((kit, i) => (
                <CartKitRow
                  key={`kit:${cartKitKey(kit)}`}
                  kit={kit}
                  index={items.length + i}
                  priced={pricing.kitFor(kit)}
                />
              ))}
            </AnimatePresence>

            {/* Continue shopping */}
            <div className="pt-4">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 font-body text-sm text-ibd-navy hover:text-ibd-dark transition-colors group"
              >
                <ArrowLeftIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                Continue Shopping
              </Link>
            </div>
          </div>

          {/* ── Right: Order summary ── */}
          <div className="w-full lg:w-90 shrink-0 space-y-4">
            {/* Promo code */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-3">
                Promo Code
              </h3>
              {promo?.status === "applied" ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircleIcon className="w-4 h-4 text-green-500 shrink-0" />
                    <span className="font-body font-bold text-sm text-green-700">
                      {promo.code} — {promoOffText(promo)}
                    </span>
                  </div>
                  <button
                    onClick={removePromo}
                    className="text-green-600 hover:text-green-800 transition-colors"
                    aria-label="Remove promo code"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </motion.div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && applyPromo()}
                    placeholder="Enter code"
                    className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/30 focus:border-ibd-navy transition-all"
                  />
                  <button
                    onClick={applyPromo}
                    disabled={pricing.applying || !promoInput.trim()}
                    className="px-4 py-2.5 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {pricing.applying ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : "Apply"}
                  </button>
                </div>
              )}
              {pricing.promoMessage && promo?.status !== "applied" && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-body text-xs text-red-500 mt-2"
                >
                  {pricing.promoMessage}
                </motion.p>
              )}
              <PromoBeatenNote promo={promo} onRemove={removePromo} />
            </div>

            {/* Free Shipping Progress */}
            {freeShippingProgress && (
              <FreeShippingProgress
                threshold={freeShippingProgress.threshold}
                remaining={freeShippingProgress.remaining}
                isEligible={freeShippingProgress.isEligible}
                percentage={freeShippingProgress.percentage}
                methodName={selectedShippingMethod?.name}
              />
            )}

            {/* Shipping */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-3">
                Shipping
              </h3>
              {shippingMethodsLoading ? (
                <div className="text-center py-8 text-gray-400 font-body text-sm">
                  Loading shipping options...
                </div>
              ) : regionalDelivery ? (
                <div className="flex items-start gap-2.5">
                  <TruckIcon className="w-5 h-5 shrink-0 text-ibd-navy" />
                  <p className="font-body text-sm text-gray-600">
                    Delivery charges will be calculated at checkout.
                  </p>
                </div>
              ) : shippingMethods.length === 0 ? (
                <div className="text-center py-8 text-red-500 font-body text-sm">
                  No shipping methods available
                </div>
              ) : (
                <div className="space-y-2.5">
                  {shippingMethods.map((opt) => {
                    const { baseCost, freeShippingThreshold, conditionalCost } = opt;

                    // Calculate cost for this method
                    let methodCost = baseCost;
                    if (freeShippingThreshold && currentSubtotal >= freeShippingThreshold) {
                      methodCost = 0;
                    } else if (freeShippingThreshold && currentSubtotal < freeShippingThreshold) {
                      methodCost = conditionalCost ?? baseCost;
                    }

                    const isFree = methodCost === 0;
                    const hasConditionalPricing = freeShippingThreshold != null;

                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                          shippingId === opt.id
                            ? "border-ibd-navy bg-ibd-navy/5"
                            : "border-gray-100 hover:border-gray-200"
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          <div
                            onClick={() => setShippingId(opt.id)}
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                              shippingId === opt.id ? "border-ibd-navy" : "border-gray-300"
                            }`}
                          >
                            {shippingId === opt.id && (
                              <div className="w-2 h-2 rounded-full bg-ibd-navy" />
                            )}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0" onClick={() => setShippingId(opt.id)}>
                          <div className="flex items-center justify-between">
                            <span className="font-body font-bold text-sm text-ibd-dark">
                              {opt.name}
                            </span>
                            <span
                              className={`font-body font-bold text-sm ${isFree ? "text-green-600" : "text-ibd-navy"}`}
                            >
                              {isFree ? (
                                <span className="flex items-center gap-1">
                                  <CheckCircleIcon className="w-3.5 h-3.5" />
                                  Free
                                </span>
                              ) : (
                                formatRs(methodCost)
                              )}
                            </span>
                          </div>
                          <span className="font-body text-xs text-gray-400">{opt.duration}</span>

                          {/* Conditional pricing info */}
                          {hasConditionalPricing && !isFree && (
                            <div className="mt-1.5 px-2.5 py-1.5 bg-blue-50 border border-blue-100 rounded-lg">
                              <p className="font-body text-xs text-blue-700 leading-relaxed">
                                {formatRs(methodCost)} below {formatRs(freeShippingThreshold!)},
                                then <span className="font-bold">FREE</span>
                              </p>
                            </div>
                          )}

                          {hasConditionalPricing && isFree && (
                            <div className="mt-1.5 px-2.5 py-1.5 bg-green-50 border border-green-100 rounded-lg">
                              <p className="font-body text-xs text-green-700 leading-relaxed">
                                Free shipping unlocked! 🎉
                              </p>
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Order summary */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4">
                Order Summary
              </h3>
              <div
                className={`space-y-3 transition-opacity ${pricing.updating ? "opacity-60" : ""}`}
              >
                <SummaryRow label="Subtotal" value={formatRs(view.subtotal)} />
                {kitSaving > 0 && (
                  <p className="font-body text-xs text-green-700 -mt-1.5">
                    Kits save you {formatRs(kitSaving)} against buying the products one by one
                  </p>
                )}
                {view.itemSavings > 0 && (
                  <p className="font-body text-xs text-green-700 -mt-1.5">
                    Includes {formatRs(view.itemSavings)} off with sale and quantity prices
                  </p>
                )}
                {giftWrapTotal > 0 && (
                  <SummaryRow label="Gift wrap" value={formatRs(giftWrapTotal)} />
                )}
                {!regionalDelivery && (
                  <SummaryRow
                    label={`Shipping (${selectedShippingMethod?.name ?? "Standard"})`}
                    value={shippingCost === 0 ? "Free" : formatRs(shippingCost)}
                  />
                )}
                {view.discount > 0 && view.discountLabel && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <SummaryRow
                      label={view.discountLabel}
                      value={"−" + formatRs(view.discount)}
                      highlight
                    />
                  </motion.div>
                )}
                <div className="border-t border-gray-100 pt-3 mt-1">
                  <SummaryRow
                    label={regionalDelivery ? "Total before delivery" : "Total"}
                    value={formatRs(total)}
                    bold
                  />
                </div>
              </div>
              {quote?.spend.hint && (
                <div className="mt-4">
                  <SpendHintNote hint={quote.spend.hint} />
                </div>
              )}
              {choiceMissing || pricing.hasUnavailable ? (
                <div className="mt-6">
                  <button
                    type="button"
                    disabled
                    className="w-full bg-ibd-navy text-white font-body font-bold text-sm py-3.5 rounded-xl opacity-50 cursor-not-allowed"
                  >
                    Proceed to Checkout
                  </button>
                  <p className="text-center text-xs text-amber-900 mt-2 font-body">
                    {pricing.hasUnavailable
                      ? "Remove the unavailable items first."
                      : "Choose the missing size or colour first."}
                  </p>
                </div>
              ) : (
                <Link href="/checkout" className="block w-full mt-6">
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-ibd-navy text-white font-body font-bold text-sm py-3.5 rounded-xl hover:bg-ibd-dark transition-colors flex items-center justify-center gap-2"
                  >
                    <LockIcon className="w-4 h-4" />
                    Proceed to Checkout
                  </motion.button>
                  <p className="text-center text-xs text-gray-500 mt-2 font-body">
                    ✓ No account required
                  </p>
                </Link>
              )}

              {/* Trust badges */}
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-4">
                {[
                  { icon: <ShieldIcon className="w-4 h-4" />, label: "Secure" },
                  {
                    icon: <TruckIcon className="w-4 h-4" />,
                    label: regionalDelivery
                      ? "Nationwide delivery"
                      : `${STANDARD_DELIVERY_DAYS} days delivery`,
                  },
                  { icon: <RefreshIcon className="w-4 h-4" />, label: "3-day returns" },
                  { icon: <UserIcon className="w-4 h-4" />, label: "Guest Checkout" },
                ].map(({ icon, label }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center gap-1 text-gray-400 min-w-17.5"
                  >
                    {icon}
                    <span className="font-body text-xs uppercase tracking-wide text-center">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Cart item row ────────────────────────────────────────────
function CartItemRow({
  item,
  index,
  needsOption,
  priced,
  unavailable,
}: {
  item: CartItem;
  index: number;
  needsOption: boolean;
  /** The server's price for this line; absent while it loads or when the quote failed (stored price shows) */
  priced: QuoteLine | undefined;
  unavailable: QuoteUnavailable | undefined;
}) {
  const unitPrice = priced?.unitPrice ?? item.priceValue;
  const regularPrice =
    priced && priced.regularUnitPrice > priced.unitPrice ? priced.regularUnitPrice : null;
  const lineTotal = priced?.lineTotal ?? item.priceValue * item.quantity;
  const { removeItem, updateQuantity, setGiftWrap } = useCartStore();
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const storeSettings = useStoreSettings();
  const wrapOffered = storeSettings.features.giftWrap && item.giftWrapAvailable !== false;
  const [wrapMessage, setWrapMessage] = useState(item.giftMessage ?? "");

  const syncWrap = async (giftWrap: boolean, message: string) => {
    if (isAuthenticated && item.cartItemId) {
      try {
        const res = await updateCartItem(item.cartItemId, {
          giftWrap,
          giftMessage: giftWrap ? message || null : null,
        });
        if (!res.success) {
          toast.error(res.message || "Could not update gift wrap. Please try again.");
          return false;
        }
      } catch (error) {
        console.error("[Cart] Failed to update gift wrap in backend:", error);
        toast.error("Could not update gift wrap. Please try again.");
        return false;
      }
    }
    return true;
  };

  const handleWrapToggle = async (checked: boolean) => {
    if (!(await syncWrap(checked, wrapMessage))) return;
    setGiftWrap(item.id, item.variantId, checked, checked ? wrapMessage : undefined);
    if (!checked) setWrapMessage("");
  };

  const handleWrapMessageBlur = async () => {
    if (!item.giftWrap) return;
    const cleaned = cleanGiftMessage(wrapMessage);
    setWrapMessage(cleaned);
    if (cleaned === (item.giftMessage ?? "")) return;
    if (await syncWrap(true, cleaned)) setGiftWrap(item.id, item.variantId, true, cleaned);
  };

  // One change to the line at a time: a second press would be worked out from the old quantity
  const [saving, setSaving] = useState(false);

  const handleRemove = async () => {
    if (saving) return;
    // Sync to backend if authenticated
    if (isAuthenticated && item.cartItemId) {
      setSaving(true);
      try {
        const res = await removeFromCartAPI(item.cartItemId);
        // "Not found": the account has dropped the line already
        if (!res.success && res.error?.code !== "NOT_FOUND") {
          toast.error(res.message || "Failed to remove item. Please try again.");
          setSaving(false);
          return;
        }
      } catch (error) {
        console.error("[Cart] Failed to remove item from backend:", error);
        toast.error("Failed to remove item. Please try again.");
        setSaving(false);
        return;
      }
    }
    // Update local store
    removeItem(item.id, item.variantId);
    toast.success("Item removed from cart");
  };

  const handleUpdateQuantity = async (newQuantity: number) => {
    if (newQuantity < 1) {
      handleRemove();
      return;
    }

    if (saving) return;
    // Sync to backend if authenticated
    if (isAuthenticated && item.cartItemId) {
      setSaving(true);
      try {
        const res = await updateCartItem(item.cartItemId, { quantity: newQuantity });
        if (!res.success) {
          toast.error(res.message || "Could not change the quantity. Please try again.");
          return;
        }
      } catch (error) {
        console.error("[Cart] Failed to update quantity in backend:", error);
        toast.error("Failed to update quantity. Please try again.");
        return;
      } finally {
        setSaving(false);
      }
    }
    // Update local store
    updateQuantity(item.id, newQuantity, item.variantId);
  };

  return (
    <motion.div
      layout
      variants={listItem}
      custom={index}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="bg-white w-[85vw] md:w-auto rounded-2xl p-4 shadow-sm border border-gray-100"
    >
      {/* Mobile layout */}
      <div className="flex gap-4 md:hidden">
        <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-gray-50">
          <Link href={`/product/${item.slug}`} target="_blank">
            <Image src={item.image} alt={item.name} fill className="object-cover" sizes="80px" />
          </Link>
        </div>
        <div className="flex-1 min-w-0">
          <span className="font-body text-xs text-ibd-navy uppercase tracking-widest">
            {item.category}
          </span>
          <Link href={`/product/${item.slug}`} target="_blank">
            <h3 className="font-body font-bold text-sm text-ibd-dark leading-snug mt-0.5">
              {item.name}
            </h3>
          </Link>
          {item.variantLabel && (
            <p className="font-body text-xs text-gray-500 mt-0.5">{item.variantLabel}</p>
          )}
          <p className="font-body font-bold text-ibd-navy text-sm mt-1">
            {regularPrice !== null && (
              <span className="mr-1.5 font-normal text-gray-400 line-through">
                {formatRs(regularPrice)}
              </span>
            )}
            {formatRs(unitPrice)}
            {item.quantity > 1 && (
              <span className="ml-2 font-normal text-gray-500">· {formatRs(lineTotal)} total</span>
            )}
          </p>
          <div className="flex items-center justify-between mt-3">
            <QuantityStepper
              disabled={saving}
              quantity={item.quantity}
              onDecrement={() => handleUpdateQuantity(item.quantity - 1)}
              onIncrement={() => handleUpdateQuantity(item.quantity + 1)}
            />
            <button
              onClick={handleRemove}
              disabled={saving}
              className="p-2.5 -m-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-40"
              aria-label="Remove item"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop layout */}
      <div className="hidden md:grid grid-cols-[minmax(0,1fr)_5.5rem_8rem_6.5rem_2.5rem] gap-4 items-center">
        {/* Product */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-18 h-18 rounded-xl overflow-hidden shrink-0 bg-gray-50">
            <Link href={`/product/${item.slug}`} target="_blank">
              <Image src={item.image} alt={item.name} fill className="object-cover" sizes="72px" />
            </Link>
          </div>
          <div className="min-w-0">
            <span className="font-body text-xs text-ibd-navy uppercase tracking-widest">
              {item.category}
            </span>
            <Link href={`/product/${item.slug}`} target="_blank">
              <h3 className="font-body font-bold text-sm text-ibd-dark leading-snug mt-0.5 line-clamp-2">
                {item.name}
              </h3>
            </Link>
            {item.variantLabel && (
              <p className="font-body text-xs text-gray-500 mt-0.5 truncate">{item.variantLabel}</p>
            )}
          </div>
        </div>

        {/* Price */}
        <span className="font-body text-sm text-gray-600">
          {regularPrice !== null && (
            <span className="block text-xs text-gray-400 line-through">
              {formatRs(regularPrice)}
            </span>
          )}
          {formatRs(unitPrice)}
        </span>

        {/* Quantity */}
        <div>
          <QuantityStepper
            disabled={saving}
            quantity={item.quantity}
            onDecrement={() => handleUpdateQuantity(item.quantity - 1)}
            onIncrement={() => handleUpdateQuantity(item.quantity + 1)}
          />
        </div>

        {/* Total */}
        <span className="font-body font-bold text-sm text-ibd-navy">{formatRs(lineTotal)}</span>

        {/* Remove */}
        <button
          onClick={handleRemove}
          disabled={saving}
          className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-40"
          aria-label="Remove item"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
      <div className="md:pl-[5.5rem]">
        <LineDealNote line={priced} />
      </div>
      <LineUnavailableNote unavailable={needsOption ? undefined : unavailable} />
      {needsOption && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-body text-xs text-amber-900"
        >
          Choose a size or colour: remove this item, then{" "}
          <Link href={`/product/${item.slug}`} className="font-bold underline">
            add it again with your choice
          </Link>
          .
        </p>
      )}
      {wrapOffered && (
        <div className="mt-3 md:pl-[5.5rem]" onBlur={handleWrapMessageBlur}>
          <GiftWrapOption
            compact
            fee={storeSettings.giftWrapFee}
            checked={item.giftWrap === true}
            message={wrapMessage}
            onCheckedChange={handleWrapToggle}
            onMessageChange={setWrapMessage}
          />
        </div>
      )}
    </motion.div>
  );
}

// ─── Kit row ──────────────────────────────────────────────────
function CartKitRow({
  kit,
  index,
  priced,
}: {
  kit: CartKit;
  index: number;
  /** The server's price for this kit line; absent while it loads or when the quote failed (stored price shows) */
  priced: QuoteKit | undefined;
}) {
  const { removeKit, updateKitQuantity } = useCartStore();
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const key = cartKitKey(kit);

  const kitPrice = priced?.kitPrice || kit.price;
  const lineTotal = priced?.lineTotal || kit.price * kit.quantity;
  const problem = kitProblem(priced);
  // What the kit holds, from the server once priced ("Notebook × 2, Bag (Red) × 1"), else what was picked
  const contents = priced
    ? priced.parts
        .map((p) => `${p.name}${p.variantName ? ` (${p.variantName})` : ""} × ${p.quantity}`)
        .join(", ")
    : (kit.choiceLabels ?? []).join(", ");

  const [saving, setSaving] = useState(false);

  const handleRemove = async () => {
    if (saving) return;
    if (isAuthenticated && kit.cartKitId) {
      setSaving(true);
      try {
        const res = await removeCartKit(kit.cartKitId);
        if (!res.success && res.error?.code !== "NOT_FOUND") {
          toast.error(res.message || "Failed to remove the kit. Please try again.");
          setSaving(false);
          return;
        }
      } catch (error) {
        console.error("[Cart] Failed to remove kit from backend:", error);
        toast.error("Failed to remove the kit. Please try again.");
        setSaving(false);
        return;
      }
    }
    removeKit(key);
    toast.success("Kit removed from cart");
  };

  const handleUpdateQuantity = async (quantity: number) => {
    if (quantity < 1) {
      void handleRemove();
      return;
    }
    if (saving) return;
    if (isAuthenticated && kit.cartKitId) {
      setSaving(true);
      try {
        const res = await updateCartKit(kit.cartKitId, quantity);
        if (!res.success) {
          toast.error(res.message || "Could not change the quantity. Please try again.");
          return;
        }
      } catch (error) {
        console.error("[Cart] Failed to update kit quantity in backend:", error);
        toast.error("Failed to update quantity. Please try again.");
        return;
      } finally {
        setSaving(false);
      }
    }
    updateKitQuantity(key, quantity);
  };

  return (
    <motion.div
      layout
      variants={listItem}
      custom={index}
      initial="hidden"
      animate="visible"
      exit="exit"
      data-testid="cart-kit-row"
      className="bg-white w-[85vw] md:w-auto rounded-2xl p-4 shadow-sm border border-gray-100"
    >
      <div className="flex gap-4">
        <div className="relative w-20 h-20 md:w-18 md:h-18 rounded-xl overflow-hidden shrink-0 bg-gray-50">
          <Link href={kitPath(kit.slug)}>
            <Image src={kit.image} alt={kit.name} fill className="object-cover" sizes="80px" />
          </Link>
        </div>
        <div className="flex-1 min-w-0">
          <span className="font-body text-xs text-green-800 uppercase tracking-widest">Kit</span>
          <Link href={kitPath(kit.slug)}>
            <h3 className="font-body font-bold text-sm text-ibd-dark leading-snug mt-0.5">
              {kit.name}
            </h3>
          </Link>
          {contents && (
            <p className="font-body text-xs text-gray-500 mt-0.5 line-clamp-3">{contents}</p>
          )}
          <p className="font-body font-bold text-ibd-navy text-sm mt-1">
            {formatRs(kitPrice)}
            {kit.quantity > 1 && (
              <span className="ml-2 font-normal text-gray-500">· {formatRs(lineTotal)} total</span>
            )}
          </p>
          {priced?.saving ? (
            <p className="font-body text-xs text-green-700 mt-0.5">
              You save {formatRs(priced.saving)} against the products one by one
            </p>
          ) : null}
          <div className="flex items-center justify-between mt-3">
            <QuantityStepper
              disabled={saving}
              quantity={kit.quantity}
              onDecrement={() => handleUpdateQuantity(kit.quantity - 1)}
              onIncrement={() => handleUpdateQuantity(kit.quantity + 1)}
            />
            <button
              onClick={handleRemove}
              disabled={saving}
              className="p-2.5 -m-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-40"
              aria-label={`Remove ${kit.name}`}
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      {problem && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-body text-xs text-amber-900"
        >
          {problem}{" "}
          {priced?.issues[0]?.reason === "OUT_OF_STOCK"
            ? "Change the quantity or remove it to continue."
            : "Remove it to continue."}
        </p>
      )}
    </motion.div>
  );
}

// ─── Quantity stepper ─────────────────────────────────────────
function QuantityStepper({
  quantity,
  onDecrement,
  onIncrement,
  disabled,
}: {
  disabled?: boolean;
  quantity: number;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={onDecrement}
        disabled={disabled}
        className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-50 hover:text-ibd-dark transition-colors font-bold text-lg leading-none disabled:opacity-40"
        aria-label="Decrease quantity"
      >
        −
      </button>
      <motion.span
        key={quantity}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="w-8 text-center font-body font-bold text-sm text-ibd-dark select-none"
      >
        {quantity}
      </motion.span>
      <button
        onClick={onIncrement}
        disabled={disabled}
        className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-50 hover:text-ibd-dark transition-colors font-bold text-lg leading-none disabled:opacity-40"
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}

// ─── Summary row ──────────────────────────────────────────────
function SummaryRow({
  label,
  value,
  bold,
  highlight,
}: {
  label: string;
  value: string;
  bold?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={`font-body text-sm ${bold ? "font-bold text-ibd-dark text-base" : "text-gray-500"}`}
      >
        {label}
      </span>
      <span
        className={`font-body text-sm ${bold ? "font-bold text-ibd-dark text-base" : ""} ${highlight ? "text-green-600 font-bold" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────
function EmptyCart() {
  const { status } = useSession();

  return (
    <motion.div
      variants={fadeIn}
      initial="hidden"
      animate="visible"
      // Spec 059: as tall as the loading skeleton (min-h-screen), so the footer does not jump up into view
      // when an empty cart replaces it (phone CLS was 0.168).
      className="min-h-screen flex flex-col items-center justify-center text-center px-6 py-20"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
        className="w-24 h-24 rounded-full bg-ibd-cream flex items-center justify-center mb-6"
      >
        <CartEmptyIcon className="w-12 h-12 text-ibd-navy/40" />
      </motion.div>
      <h1 className="font-heading text-2xl text-ibd-dark mb-3">Your cart is empty</h1>
      <p className="font-body text-gray-500 text-sm max-w-xs mb-8">
        Looks like you haven&apos;t added anything yet. Explore our stationery collection and find
        something you love.
      </p>
      <Link href="/products" className="btn-primary">
        Start Shopping
      </Link>
      {/* A shopper on a new device has nothing here, and cannot reach the checkout gate (spec 055) */}
      {features.checkoutGate && status === "unauthenticated" && (
        <SavedCheckoutLink className="mt-10 w-full max-w-md text-left" />
      )}
    </motion.div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────
function CartSkeleton() {
  return (
    <PageSkeleton label="Loading your cart" withCount>
      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 space-y-4">
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} className="p-4 shadow-none">
              <div className="flex items-center gap-4">
                <Skeleton className="size-16 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <div className="hidden items-center gap-6 md:flex">
                  <Skeleton className="h-8 w-24 rounded-xl" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="size-8 rounded-lg" />
                </div>
              </div>
            </SkeletonCard>
          ))}
        </div>
        <div className="w-full space-y-4 lg:w-90">
          {[100, 180, 220].map((height, i) => (
            <SkeletonCard key={i} className="shadow-none" style={{ height }} />
          ))}
        </div>
      </div>
    </PageSkeleton>
  );
}

// ─── SVG Icons ────────────────────────────────────────────────
function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d={d} />
    </svg>
  );
}

const ArrowLeftIcon = (p: { className?: string }) => <Icon {...p} d="M19 12H5M12 19l-7-7 7-7" />;
const TrashIcon = (p: { className?: string }) => (
  <Icon {...p} d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
);
const XIcon = (p: { className?: string }) => <Icon {...p} d="M18 6L6 18M6 6l12 12" />;
const LockIcon = (p: { className?: string }) => (
  <Icon
    {...p}
    d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4"
  />
);
const ShieldIcon = (p: { className?: string }) => (
  <Icon {...p} d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
);
const TruckIcon = (p: { className?: string }) => (
  <Icon
    {...p}
    d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8zM5.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM18.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"
  />
);
const RefreshIcon = (p: { className?: string }) => (
  <Icon {...p} d="M23 4v6h-6M1 20v-6h6M3.5 9A9 9 0 0121 12M20.5 15A9 9 0 013 12" />
);
const UserIcon = (p: { className?: string }) => (
  <Icon {...p} d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" />
);
const SpinnerIcon = (p: { className?: string }) => (
  <Icon
    {...p}
    d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
  />
);

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function CartEmptyIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
    </svg>
  );
}
