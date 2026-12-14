"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Check, Copy, Gift, Loader2 } from "lucide-react";
import { createManualOrder } from "@/app/actions/manualOrders";
import { getProductById } from "@/app/actions/products";
import { getProductVariants } from "@/app/actions/variants";
import { formatRs, deliveryCostFor } from "@/lib/shipping";
import { useManualQuote } from "@/hooks/useManualQuote";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { humanOrderNumber } from "@/lib/orderNumber";
import { normalizePhone } from "@/lib/validators/checkout";
import {
  MANUAL_CHANNELS,
  manualChannelLabel,
  manualDiscountToSend,
  manualPricing,
  manualQuotePlan,
  roundMoney,
  toAmount,
  validateManualOrderForm,
  type ManualDraftItem,
  type ManualDraftKit,
  type ManualOrderFormValues,
} from "@/lib/manualOrder";
import type { QuoteLine } from "@/types/quote";
import type { QuoteKit } from "@/types/kits";
import type {
  CreateManualOrderData,
  ManualOrderChannel,
  Order,
  PaymentAccountsResponse,
  ShippingMethod,
} from "@/types/api";
import RegionSelect from "@/components/address/RegionSelect";
import { methodsForRegion, resolveRegion } from "@/lib/deliveryRegions";
import ItemPicker from "./ItemPicker";
import KitPicker from "./KitPicker";
import ManualOrderSummary from "./ManualOrderSummary";

const ACCOUNT_OPTIONS = [
  { value: "bank", label: "Bank account" },
  { value: "easypaisa", label: "Easypaisa" },
  { value: "jazzcash", label: "JazzCash" },
  { value: "nayapay", label: "Nayapay" },
] as const;

const newIdempotencyKey = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

const EMPTY_VALUES: ManualOrderFormValues = {
  channel: "PHONE",
  fullName: "",
  phoneNumber: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  shippingMethodId: "",
  feeOverride: false,
  shippingFee: "",
  discountAmount: "",
  discountReason: "",
  paymentMethod: "COD",
  paymentReceived: false,
  paymentAccountSelected: "",
  notes: "",
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 font-body text-xs text-red-600">{message}</p>;
}

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-body text-sm text-ibd-dark outline-none transition focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20";

/**
 * Manual-order form (spec 051 §1, backend 054). One order at a time, entered by admins and
 * moderators. Moderators never see a price, fee or discount control — the backend refuses those
 * fields from them as well.
 */
export default function ManualOrderForm({
  shippingMethods: allMethods,
  regionalDelivery,
  giftWrap,
  paymentAccounts,
}: {
  shippingMethods: ShippingMethod[];
  /** Delivery is priced by region (spec 060) */
  regionalDelivery: boolean;
  giftWrap: { enabled: boolean; fee: number };
  paymentAccounts: PaymentAccountsResponse | null;
}) {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const router = useRouter();

  const [values, setValues] = useState<ManualOrderFormValues>(EMPTY_VALUES);
  const [items, setItems] = useState<ManualDraftItem[]>([]);
  const [kits, setKits] = useState<ManualDraftKit[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshingPrices, setRefreshingPrices] = useState(false);
  const [saved, setSaved] = useState<Order | null>(null);
  const { copied, copy, reset: resetCopied } = useCopyToClipboard();

  // One key per filled-in order. It is rotated after a successful save and whenever the payload
  // changes after a failed attempt, so an identical retry replays instead of taking stock twice.
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);
  const [attemptedPayload, setAttemptedPayload] = useState<string | null>(null);

  const setValue = <K extends keyof ManualOrderFormValues>(
    key: K,
    value: ManualOrderFormValues[K],
  ) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  // Only what the address's region offers, at its price. The choice is kept while it is not offered, and reads as none.
  const region = resolveRegion(values.state, values.city);
  const shippingMethods = useMemo(
    () => (regionalDelivery ? methodsForRegion(allMethods, region) : allMethods),
    [allMethods, regionalDelivery, region],
  );
  const selectedMethod = useMemo(
    () => shippingMethods.find((method) => method.id === values.shippingMethodId) ?? null,
    [shippingMethods, values.shippingMethodId],
  );

  // The server prices what staff did not price by hand, plus kits (spec 054 FE 5c); the form adds hand-priced lines,
  // works out delivery on every line and compares spend and save with the staff discount.
  const plan = useMemo(
    () => manualQuotePlan(items, kits, { isAdmin, giftWrapEnabled: giftWrap.enabled }),
    [items, kits, isAdmin, giftWrap.enabled],
  );
  const manualQuote = useManualQuote(plan.request);
  const quoteNeeded = plan.request !== null;
  const typedDiscount = isAdmin ? toAmount(values.discountAmount) : 0;

  const pricing = useMemo(
    () =>
      manualPricing({
        quote: manualQuote.quote,
        items,
        kits,
        isAdmin,
        giftWrapFee: giftWrap.fee,
        giftWrapEnabled: giftWrap.enabled,
        shippingMethod: selectedMethod,
        shippingOverride: isAdmin && values.feeOverride ? toAmount(values.shippingFee) : null,
        manualDiscount: typedDiscount,
        quoteNeeded,
      }),
    [
      manualQuote.quote,
      items,
      kits,
      isAdmin,
      giftWrap.fee,
      giftWrap.enabled,
      selectedMethod,
      values.feeOverride,
      values.shippingFee,
      typedDiscount,
      quoteNeeded,
    ],
  );
  const totals = pricing;
  const goodsSubtotal = pricing.goods;
  const pricedDelivery = deliveryCostFor(selectedMethod, goodsSubtotal);
  const delivery = pricing.delivery;

  // The server's price for each line it priced, by the form's own keys (a quote line's index is its place in the request).
  const quoteLines = useMemo(() => {
    const byKey: Record<string, QuoteLine> = {};
    for (const line of manualQuote.quote?.lines ?? []) {
      const key = plan.itemKeys[line.index];
      if (key) byKey[key] = line;
    }
    return byKey;
  }, [manualQuote.quote, plan.itemKeys]);
  const quoteKits = useMemo(() => {
    const byKey: Record<string, QuoteKit> = {};
    for (const kit of manualQuote.quote?.kits ?? []) {
      const key = plan.kitKeys[kit.index];
      if (key) byKey[key] = kit;
    }
    return byKey;
  }, [manualQuote.quote, plan.kitKeys]);

  // Saving waits for a price the server gave for exactly these lines, and stops for a line it could not price.
  const quoteProblem = useMemo(() => {
    if (!quoteNeeded) return null;
    const answer = manualQuote.quote;
    if (!answer) return null;
    const gone = answer.unavailable.find((entry) => entry.reason !== "OPTION_REQUIRED");
    if (gone) return gone.message;
    const kitIssue = answer.kits.find((kit) => kit.issues.length > 0)?.issues[0];
    return kitIssue ? kitIssue.message : null;
  }, [quoteNeeded, manualQuote.quote]);
  const pricingBlocked = quoteNeeded && manualQuote.status !== "ready";
  const cannotSave = pricingBlocked || quoteProblem !== null;

  const dirty =
    !saved &&
    (items.length > 0 ||
      kits.length > 0 ||
      values.fullName.trim() !== "" ||
      values.phoneNumber.trim() !== "" ||
      values.email.trim() !== "" ||
      values.addressLine1.trim() !== "" ||
      values.city.trim() !== "" ||
      values.notes.trim() !== "" ||
      values.discountAmount.trim() !== "");

  // Warn before a reload or a closed tab (client-side links ask explicitly below).
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const chooseMethod = (shippingMethodId: string) => {
    const method = shippingMethods.find((option) => option.id === shippingMethodId);
    const computed = deliveryCostFor(method, goodsSubtotal);
    setValues((previous) => ({
      ...previous,
      shippingMethodId,
      feeOverride: false,
      shippingFee: String(computed),
    }));
  };

  /** Reload catalogue prices after a 409, so the shop sees exactly what changed. */
  const refreshLinePrices = async () => {
    setRefreshingPrices(true);
    try {
      const refreshed = await Promise.all(
        items.map(async (item) => {
          const [productResponse, variantsResponse] = await Promise.all([
            getProductById(item.productId, { admin: true }),
            getProductVariants(item.productId, { admin: true }),
          ]);
          const product = productResponse.success ? productResponse.data : undefined;
          const variants = variantsResponse.success
            ? (variantsResponse.data?.variants ?? item.variants)
            : item.variants;
          const variant = variants.find((option) => option.id === item.variantId);
          const catalogue = toAmount(variant?.price ?? product?.price ?? item.productPrice);
          return {
            ...item,
            productName: product?.name ?? item.productName,
            productPrice: toAmount(product?.price ?? item.productPrice),
            productStock: product?.stockQuantity ?? item.productStock,
            giftWrapAvailable: product?.giftWrapAvailable ?? item.giftWrapAvailable,
            variants,
            unitPrice: item.priceOverride ? item.unitPrice : catalogue,
          };
        }),
      );
      setItems(refreshed);
      await manualQuote.refreshNow();
      toast.info("Prices reloaded — review the new total before saving.");
    } finally {
      setRefreshingPrices(false);
    }
  };

  const resetForm = () => {
    setValues(EMPTY_VALUES);
    setItems([]);
    setKits([]);
    setErrors({});
    setSaveError("");
    setSaved(null);
    setAttemptedPayload(null);
    setIdempotencyKey(newIdempotencyKey());
    resetCopied();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || cannotSave) return;

    const nextErrors = validateManualOrderForm(
      { ...values, shippingMethodId: selectedMethod?.id ?? "" },
      items,
      { isAdmin, goodsSubtotal: totals.goods },
      kits,
    );
    setErrors(nextErrors);
    setSaveError("");
    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0]!;
      document.getElementById(`manual-${firstKey.replaceAll(".", "-")}`)?.focus();
      return;
    }

    const payload: CreateManualOrderData = {
      channel: values.channel as ManualOrderChannel,
      fullName: values.fullName.trim(),
      phoneNumber: normalizePhone(values.phoneNumber),
      addressLine1: values.addressLine1.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        ...(item.variantId ? { variantId: item.variantId } : {}),
        ...(isAdmin && item.priceOverride ? { unitPrice: roundMoney(item.unitPrice) } : {}),
        ...(giftWrap.enabled && item.giftWrap && item.giftWrapAvailable
          ? {
              giftWrap: true,
              ...(item.giftMessage.trim() ? { giftMessage: item.giftMessage.trim() } : {}),
            }
          : {}),
      })),
      ...(kits.length > 0
        ? {
            kits: kits.map((line) => ({
              kitId: line.kit.id,
              quantity: line.quantity,
              ...(Object.keys(line.choices).length > 0 ? { choices: line.choices } : {}),
            })),
          }
        : {}),
      shippingMethodId: values.shippingMethodId,
      paymentMethod: values.paymentMethod,
      paymentReceived: values.paymentMethod === "BANK_TRANSFER" && values.paymentReceived,
      expectedTotal: totals.total,
      ...(values.email.trim() ? { email: values.email.trim().toLowerCase() } : {}),
      ...(values.addressLine2.trim() ? { addressLine2: values.addressLine2.trim() } : {}),
      ...(values.postalCode.trim() ? { postalCode: values.postalCode.trim() } : {}),
      ...(isAdmin && values.feeOverride ? { shippingCost: roundMoney(delivery) } : {}),
      // The staff discount only: when spend and save is bigger the server uses its own saving and says so.
      ...(isAdmin && manualDiscountToSend(typedDiscount, totals.goods) > 0
        ? {
            discountAmount: manualDiscountToSend(typedDiscount, totals.goods),
            discountReason: values.discountReason.trim(),
          }
        : {}),
      ...(values.paymentMethod === "BANK_TRANSFER" && values.paymentAccountSelected
        ? { paymentAccountSelected: values.paymentAccountSelected as "bank" }
        : {}),
      ...(values.notes.trim() ? { notes: values.notes.trim() } : {}),
    };

    const payloadJson = JSON.stringify(payload);
    let key = idempotencyKey;
    if (attemptedPayload !== null && attemptedPayload !== payloadJson) {
      key = newIdempotencyKey();
      setIdempotencyKey(key);
    }
    setAttemptedPayload(payloadJson);

    setSaving(true);
    try {
      const response = await createManualOrder(payload, key);
      if (response.success && response.data) {
        setSaved(response.data);
        setAttemptedPayload(null);
        setIdempotencyKey(newIdempotencyKey());
        toast.success("Manual order created");
        router.refresh();
        return;
      }

      const message = response.message || "Could not create the order.";
      setSaveError(message);
      if (/price mismatch|recalculated total/i.test(message)) {
        await refreshLinePrices();
      }
    } catch {
      setSaveError("Could not create the order. Check the connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const copyNumber = async () => {
    if (!saved) return;
    await copy(humanOrderNumber(saved), {
      onSuccess: () => toast.success("Order number copied"),
      onError: () => toast.error("Could not copy — select the number instead."),
    });
  };

  if (saved) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-2xl border border-green-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
              <Check className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-xl text-ibd-dark">Manual order created</h1>
              <p className="font-body text-sm text-gray-500">
                Stock has been taken and the shop has been notified.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-ibd-cream/40 p-4">
            <p className="font-body text-xs uppercase tracking-wide text-gray-500">Order number</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <p className="font-heading text-2xl text-ibd-navy">{humanOrderNumber(saved)}</p>
              <button
                type="button"
                onClick={() => void copyNumber()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 font-body text-xs font-bold text-ibd-navy hover:bg-gray-50"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 font-body text-sm">
              <div>
                <dt className="text-xs text-gray-500">Total</dt>
                <dd className="font-bold text-ibd-dark">{formatRs(saved.total)}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">From</dt>
                <dd className="font-bold text-ibd-dark">{manualChannelLabel(saved.channel)}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Payment</dt>
                <dd className="font-bold text-ibd-dark">
                  {saved.paymentMethod === "COD"
                    ? "Cash on delivery"
                    : saved.paymentStatus === "PAID"
                      ? "Bank transfer — received"
                      : "Bank transfer — awaiting payment"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Customer</dt>
                <dd className="font-bold text-ibd-dark">
                  {saved.shippingAddress?.fullName ?? values.fullName}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/admin/orders"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-ibd-navy px-4 font-body text-sm font-bold text-white transition-colors hover:bg-ibd-dark"
            >
              View orders
            </Link>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white px-4 font-body text-sm font-bold text-ibd-navy transition-colors hover:bg-gray-50"
            >
              New order
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-xl text-ibd-dark sm:text-2xl">New manual order</h1>
            <p className="mt-1 font-body text-xs text-gray-500 sm:text-sm">
              Enter an order taken on WhatsApp, Messenger, the phone or in the shop.
            </p>
          </div>
          <Link
            href="/admin/orders"
            onClick={(event) => {
              if (dirty && !window.confirm("Leave without saving this order?")) {
                event.preventDefault();
              }
            }}
            className="inline-flex min-h-10 items-center rounded-xl border border-gray-200 bg-white px-4 font-body text-sm font-bold text-gray-600 transition-colors hover:bg-gray-50"
          >
            Back to orders
          </Link>
        </div>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start"
      >
        <div className="space-y-4">
          {/* Order from */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-heading text-lg text-ibd-dark">Order from</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {MANUAL_CHANNELS.map((channel) => (
                <label
                  key={channel.value}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-center font-body text-xs font-bold transition-colors ${
                    values.channel === channel.value
                      ? "border-ibd-navy bg-ibd-navy text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:border-ibd-navy/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="channel"
                    value={channel.value}
                    checked={values.channel === channel.value}
                    onChange={() => setValue("channel", channel.value)}
                    className="sr-only"
                  />
                  {channel.label}
                </label>
              ))}
            </div>
            <FieldError message={errors.channel} />
          </section>

          {/* Customer */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-heading text-lg text-ibd-dark">Customer</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="manual-fullName"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Name
                </label>
                <input
                  id="manual-fullName"
                  value={values.fullName}
                  onChange={(event) => setValue("fullName", event.target.value)}
                  autoComplete="off"
                  className={inputClass}
                />
                <FieldError message={errors.fullName} />
              </div>
              <div>
                <label
                  htmlFor="manual-phoneNumber"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Phone
                </label>
                <input
                  id="manual-phoneNumber"
                  type="tel"
                  inputMode="tel"
                  value={values.phoneNumber}
                  onChange={(event) => setValue("phoneNumber", event.target.value)}
                  placeholder="0300 1234567"
                  autoComplete="off"
                  className={inputClass}
                />
                <FieldError message={errors.phoneNumber} />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="manual-email"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Email <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  id="manual-email"
                  type="email"
                  inputMode="email"
                  value={values.email}
                  onChange={(event) => setValue("email", event.target.value)}
                  autoComplete="off"
                  className={inputClass}
                />
                <p className="mt-1 font-body text-[11px] text-gray-500">
                  No emails are sent to the customer without an address.
                </p>
                <FieldError message={errors.email} />
              </div>
            </div>
          </section>

          {/* Address */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-heading text-lg text-ibd-dark">Address</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="manual-addressLine1"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Address line 1
                </label>
                <input
                  id="manual-addressLine1"
                  value={values.addressLine1}
                  onChange={(event) => setValue("addressLine1", event.target.value)}
                  autoComplete="off"
                  className={inputClass}
                />
                <FieldError message={errors.addressLine1} />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="manual-addressLine2"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Address line 2 <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  id="manual-addressLine2"
                  value={values.addressLine2}
                  onChange={(event) => setValue("addressLine2", event.target.value)}
                  autoComplete="off"
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="manual-city"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  City
                </label>
                <input
                  id="manual-city"
                  value={values.city}
                  onChange={(event) => setValue("city", event.target.value)}
                  readOnly={region === "KARACHI"}
                  autoComplete="off"
                  className={inputClass}
                />
                <FieldError message={errors.city} />
              </div>
              <div>
                <label
                  htmlFor="manual-state"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Province / Region
                </label>
                <RegionSelect
                  id="manual-state"
                  province={values.state}
                  city={values.city}
                  onChange={({ province, city }) =>
                    setValues((previous) => ({ ...previous, state: province, city }))
                  }
                  className={inputClass}
                  invalid={!!errors.state}
                />
                <FieldError message={errors.state} />
              </div>
              <div>
                <label
                  htmlFor="manual-postalCode"
                  className="mb-1 block font-body text-xs font-semibold text-gray-600"
                >
                  Postal code <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  id="manual-postalCode"
                  value={values.postalCode}
                  onChange={(event) => setValue("postalCode", event.target.value)}
                  autoComplete="off"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Items */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <ItemPicker
              items={items}
              onChange={setItems}
              isAdmin={isAdmin}
              giftWrapEnabled={giftWrap.enabled}
              giftWrapFee={giftWrap.fee}
              errors={errors}
              quoteLines={quoteLines}
              hasKits={kits.length > 0}
            />
            <div className="mt-6 empty:hidden">
              <KitPicker kits={kits} onChange={setKits} errors={errors} quoteKits={quoteKits} />
            </div>
          </section>

          {/* Delivery */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-heading text-lg text-ibd-dark">Delivery</h2>
            <div className="mt-3">
              <label
                htmlFor="manual-shippingMethodId"
                className="mb-1 block font-body text-xs font-semibold text-gray-600"
              >
                Delivery method
              </label>
              <select
                id="manual-shippingMethodId"
                value={selectedMethod?.id ?? ""}
                onChange={(event) => chooseMethod(event.target.value)}
                disabled={regionalDelivery && !region}
                className={inputClass}
              >
                <option value="">
                  {regionalDelivery && !region
                    ? "Select a province first"
                    : "Choose a delivery method…"}
                </option>
                {shippingMethods.map((method) => (
                  <option key={method.id} value={method.id}>
                    {method.name} — {method.duration} ·{" "}
                    {deliveryCostFor(method, goodsSubtotal) === 0
                      ? "Free"
                      : formatRs(deliveryCostFor(method, goodsSubtotal))}
                  </option>
                ))}
              </select>
              <FieldError message={errors.shippingMethodId} />

              {selectedMethod && (
                <p className="mt-2 font-body text-xs text-gray-500">
                  Delivery for this order:{" "}
                  <span className="font-bold text-ibd-dark">
                    {pricedDelivery === 0 ? "Free" : formatRs(pricedDelivery)}
                  </span>
                </p>
              )}

              {isAdmin && selectedMethod && (
                <div className="mt-3 rounded-xl bg-ibd-cream/40 p-3">
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 font-body text-xs font-semibold text-ibd-dark">
                    <input
                      type="checkbox"
                      checked={values.feeOverride}
                      onChange={(event) => {
                        setValue("feeOverride", event.target.checked);
                        if (event.target.checked) {
                          setValue("shippingFee", String(pricedDelivery));
                        }
                      }}
                      className="h-4 w-4 rounded border-gray-300 text-ibd-navy focus:ring-ibd-navy"
                    />
                    Override the delivery fee for this order
                  </label>
                  {values.feeOverride && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        id="manual-shippingFee"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        value={values.shippingFee}
                        onChange={(event) => setValue("shippingFee", event.target.value)}
                        aria-label="Delivery fee"
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setValue("feeOverride", false);
                          setValue("shippingFee", String(pricedDelivery));
                        }}
                        className="min-h-10 shrink-0 rounded-xl border border-gray-200 bg-white px-3 font-body text-xs font-bold text-gray-600 hover:bg-gray-50"
                      >
                        Reset
                      </button>
                    </div>
                  )}
                  <p className="mt-1 font-body text-[11px] text-gray-500">
                    Method price {pricedDelivery === 0 ? "Free" : formatRs(pricedDelivery)}. The
                    change affects this order only.
                  </p>
                  <FieldError message={errors.shippingFee} />
                </div>
              )}
            </div>
          </section>

          {/* Discount (admins only) */}
          {isAdmin && (
            <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="font-heading text-lg text-ibd-dark">Discount</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="manual-discountAmount"
                    className="mb-1 block font-body text-xs font-semibold text-gray-600"
                  >
                    Amount <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <input
                    id="manual-discountAmount"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={values.discountAmount}
                    onChange={(event) => setValue("discountAmount", event.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1 font-body text-[11px] text-gray-500">
                    Up to the goods total ({formatRs(goodsSubtotal)}). A zero total is allowed.
                  </p>
                  <FieldError message={errors.discountAmount} />
                  {typedDiscount > 0 && pricing.spendDealName && (
                    <p className="mt-1 font-body text-[11px] font-semibold text-amber-800">
                      Spend and save ({pricing.spendDealName}) saves {formatRs(pricing.discount)},
                      which is at least as much, so it is used instead of this discount.
                    </p>
                  )}
                  {typedDiscount > 0 && pricing.spendLost && (
                    <p className="mt-1 font-body text-[11px] text-gray-500">
                      This discount saves more than spend and save ({pricing.spendLost.dealName},{" "}
                      {formatRs(pricing.spendLost.saving)}), so it is used.
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="manual-discountReason"
                    className="mb-1 block font-body text-xs font-semibold text-gray-600"
                  >
                    Reason
                  </label>
                  <input
                    id="manual-discountReason"
                    value={values.discountReason}
                    onChange={(event) => setValue("discountReason", event.target.value)}
                    className={inputClass}
                  />
                  <FieldError message={errors.discountReason} />
                </div>
              </div>
            </section>
          )}

          {/* Payment */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-heading text-lg text-ibd-dark">Payment</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(
                [
                  { value: "COD", label: "Cash on delivery" },
                  { value: "BANK_TRANSFER", label: "Bank transfer" },
                ] as const
              ).map((option) => (
                <label
                  key={option.value}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 font-body text-sm font-bold transition-colors ${
                    values.paymentMethod === option.value
                      ? "border-ibd-navy bg-ibd-navy text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:border-ibd-navy/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.value}
                    checked={values.paymentMethod === option.value}
                    onChange={() => {
                      setValue("paymentMethod", option.value);
                      if (option.value === "COD") {
                        setValue("paymentReceived", false);
                        setValue("paymentAccountSelected", "");
                      }
                    }}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>

            {values.paymentMethod === "BANK_TRANSFER" && (
              <div className="mt-3 rounded-xl bg-ibd-cream/40 p-3">
                <label className="flex min-h-9 cursor-pointer items-center gap-2 font-body text-xs font-semibold text-ibd-dark">
                  <input
                    type="checkbox"
                    checked={values.paymentReceived}
                    onChange={(event) => setValue("paymentReceived", event.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-ibd-navy focus:ring-ibd-navy"
                  />
                  The money has already arrived
                </label>
                <p className="mt-1 font-body text-[11px] leading-relaxed text-gray-500">
                  {values.paymentReceived
                    ? "The order is confirmed and marked paid now. Choose the account it arrived in."
                    : "The order waits for payment; confirm it later in Payment verification."}
                </p>

                <div className="mt-3">
                  <label
                    htmlFor="manual-paymentAccountSelected"
                    className="mb-1 block font-body text-xs font-semibold text-gray-600"
                  >
                    Account{" "}
                    {!values.paymentReceived && (
                      <span className="font-normal text-gray-400">(optional until paid)</span>
                    )}
                  </label>
                  <select
                    id="manual-paymentAccountSelected"
                    value={values.paymentAccountSelected}
                    onChange={(event) => setValue("paymentAccountSelected", event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Choose an account…</option>
                    {ACCOUNT_OPTIONS.map((account) => {
                      const detail =
                        paymentAccounts &&
                        (account.value === "bank"
                          ? paymentAccounts.bank?.accountNumber
                          : paymentAccounts.wallets?.[account.value]);
                      return (
                        <option key={account.value} value={account.value}>
                          {account.label}
                          {detail ? ` — ${detail}` : ""}
                        </option>
                      );
                    })}
                  </select>
                  <FieldError message={errors.paymentAccountSelected} />
                </div>
              </div>
            )}
          </section>

          {/* Notes */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <label
              htmlFor="manual-notes"
              className="mb-1 block font-body text-xs font-semibold text-gray-600"
            >
              Order notes <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <textarea
              id="manual-notes"
              rows={3}
              value={values.notes}
              onChange={(event) => setValue("notes", event.target.value)}
              className={inputClass}
            />
          </section>
        </div>

        {/* Summary + submit */}
        <aside className="space-y-3 lg:sticky lg:top-20">
          <ManualOrderSummary
            pricing={pricing}
            giftWrapEnabled={giftWrap.enabled}
            quote={{
              needed: quoteNeeded,
              status: manualQuote.status,
              error: manualQuote.error,
              problem: quoteProblem,
              retry: manualQuote.retry,
            }}
          />

          {saveError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 font-body text-sm text-red-700"
            >
              {saveError}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || refreshingPrices || cannotSave}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ibd-navy px-4 font-body text-sm font-bold text-white transition-colors hover:bg-ibd-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {(saving || refreshingPrices) && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {refreshingPrices ? "Reloading prices…" : saving ? "Saving order…" : "Create order"}
          </button>
          <p className="flex items-center justify-center gap-1.5 font-body text-[11px] text-gray-500">
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            Stock is taken once the order is saved.
          </p>
        </aside>
      </form>
    </div>
  );
}
