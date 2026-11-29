/**
 * Payment method selection step (Spec 039 — Feature 1)
 *
 * COD + Bank Transfer (bank account + Easypaisa/JazzCash/Nayapay wallets).
 * Account details come from the public bank-details endpoint — never hardcoded.
 * "Continue to Review" is gated until a valid receipt token exists for
 * Bank Transfer (receipt upload is mandatory before order placement).
 */

"use client";

import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { formatRs } from "@/lib/shipping";
import { motion } from "motion/react";
import { getPaymentAccounts } from "@/app/actions/payment";
import type { PaymentAccount, PaymentAccountsResponse } from "@/types/api";
import { ReceiptUpload } from "./ReceiptUpload";
import { XPAY_MESSAGES } from "../utils/xpayMessages";
import type { PaymentFormData, ReceiptState } from "../types";

interface PaymentStepProps {
  data: PaymentFormData;
  receipt: ReceiptState | null;
  /** Exact amount the customer must transfer (order total) */
  total: number;
  onChange: (method: "cod" | "bank_transfer" | "xpay") => void;
  onAccountChange: (account: PaymentAccount) => void;
  onReceiptUpload: (token: string, meta: { fileType: string }) => void;
  onReceiptRemove: () => void;
  onBack: () => void;
  onNext: () => void;
  /**
   * Whether to offer the embedded online option at all (spec 041 §8.2).
   *
   * The parent owns this because it comes from `getXpayConfig`, which fails safe:
   * `enabled: false` or a failed config call hides the option entirely, so
   * checkout never depends on that endpoint being up.
   */
  showXpay?: boolean;
  /** Breaker OPEN — render the option visible but **disabled**, with the reason (§8.2) */
  gatewayUnavailable?: boolean;
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.18 } },
};

const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";

// Module-level cache — bank details are static; backend recommends 1h caching
let bankDetailsCache: { data: PaymentAccountsResponse; fetchedAt: number } | null = null;
const BANK_DETAILS_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Id of the "why is Pay Online greyed out" text (spec 041 §9).
 *
 * Referenced by the option's radio via `aria-describedby`, so a screen reader announces
 * the reason when the option is focused — a disabled control with no stated cause is a
 * dead end for anyone who cannot see the styling (or notice the colour change).
 */
const XPAY_UNAVAILABLE_REASON_ID = "xpay-unavailable-reason";

const ACCOUNT_OPTIONS: Array<{ value: PaymentAccount; label: string; description: string }> = [
  { value: "bank", label: "Bank Account", description: "Direct bank transfer" },
  { value: "easypaisa", label: "Easypaisa", description: "Mobile wallet transfer" },
  { value: "jazzcash", label: "JazzCash", description: "Mobile wallet transfer" },
  { value: "nayapay", label: "Nayapay", description: "Mobile wallet transfer" },
];

/** Mask an account number for display: keep the last 4 digits */
const maskNumber = (value: string): string => {
  const digits = value.replace(/\s+/g, "");
  if (digits.length <= 4) return `••••${digits}`;
  return `••••${digits.slice(-4)}`;
};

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

/**
 * Card + wallet hint icons for the Pay Online option (spec 041 §2.2 — the option
 * is labelled with what the customer can pay with). Inline SVG like the rest of
 * this component: no icon-font and no image request on the payment step.
 */
function PaymentIcons() {
  return (
    <span className="inline-flex items-center gap-1 text-ibd-navy" aria-hidden="true">
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z"
        />
      </svg>
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9.75M3 12V9.75m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9.75m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3.75"
        />
      </svg>
    </span>
  );
}

/** Copy-to-clipboard button with "Copied!" feedback */
function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        // Fallback for older browsers / non-secure contexts
        const textarea = document.createElement("textarea");
        textarea.value = value;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — no-op (user can select manually)
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void handleCopy();
      }}
      aria-label={`Copy ${label}`}
      className={`shrink-0 font-body text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
        copied
          ? "bg-green-100 text-green-700"
          : "bg-gray-100 text-gray-600 hover:bg-ibd-navy/10 hover:text-ibd-navy"
      }`}
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

export function PaymentStep({
  data,
  receipt,
  total,
  onChange,
  onAccountChange,
  onReceiptUpload,
  onReceiptRemove,
  onBack,
  onNext,
  showXpay = false,
  gatewayUnavailable = false,
}: PaymentStepProps) {
  const isBankTransfer = data.method === "bank_transfer";
  const isXpay = data.method === "xpay";

  const [accounts, setAccounts] = useState<PaymentAccountsResponse | null>(
    bankDetailsCache?.data ?? null,
  );
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [honeypot, setHoneypot] = useState("");

  // Guards against double-fetching (StrictMode double-invoke, dep re-runs)
  const fetchRequestedRef = useRef(false);

  // Load account details from the public endpoint (cached 1h module-level).
  // The ref guard ensures only ONE fetch ever fires (StrictMode double-invoke
  // safe). There is deliberately NO `cancelled` flag: StrictMode's cleanup
  // would orphan the only in-flight fetch and its response would be discarded,
  // leaving the account list permanently empty. Applying the response even
  // after cleanup is safe — React ignores state updates on unmounted components.
  useEffect(() => {
    if (!isBankTransfer) return;
    if (accounts || fetchRequestedRef.current) return;

    if (bankDetailsCache && Date.now() - bankDetailsCache.fetchedAt < BANK_DETAILS_TTL_MS) {
      setAccounts(bankDetailsCache.data);
      return;
    }

    fetchRequestedRef.current = true;
    setLoadingAccounts(true);
    setAccountsError(null);

    getPaymentAccounts()
      .then((response) => {
        setLoadingAccounts(false);
        if (response.success && response.data) {
          setAccounts(response.data);
          bankDetailsCache = { data: response.data, fetchedAt: Date.now() };
        } else {
          setAccountsError(
            response.message || "Could not load payment accounts. Please try again.",
          );
        }
      })
      .catch(() => {
        setLoadingAccounts(false);
        setAccountsError("Network error. Please try again.");
      });
  }, [isBankTransfer, accounts]);

  const retryFetchAccounts = () => {
    bankDetailsCache = null;
    fetchRequestedRef.current = false;
    setAccounts(null);
    setAccountsError(null);
  };

  /** Resolve the display number for the selected account */
  const getAccountNumber = (account: PaymentAccount): string | null => {
    if (!accounts) return null;
    if (account === "bank") return accounts.bank.accountNumber || null;
    return accounts.wallets[account] || null;
  };

  /** Account cards to render — only accounts the backend has configured */
  const configuredAccounts = accounts
    ? ACCOUNT_OPTIONS.filter((option) =>
        option.value === "bank" ? !!accounts.bank.accountNumber : !!accounts.wallets[option.value],
      )
    : [];

  const toggleReveal = (key: string) => setRevealed((prev) => ({ ...prev, [key]: !prev[key] }));

  // Gate: bank transfer requires an account selection AND an uploaded receipt.
  // Online payment has nothing to validate client-side — the element owns its own
  // validation, and the PaymentIntent is created on the panel's Pay Now click
  // (spec 041 §2.2), so the customer is always free to continue to review.
  const canContinue =
    data.method === "cod" ||
    isXpay ||
    (!!data.account && !!getAccountNumber(data.account) && !!receipt?.token);

  return (
    <motion.div
      key="payment"
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="space-y-5"
    >
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5 flex items-center gap-2">
          <StepIcon d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
          Payment Method
        </h2>

        {/* One radiogroup so the three options are announced as a single choice
            (spec 041 §9); only the online option carries a real radio input today,
            the other two keep their long-standing click-card behaviour. */}
        <div className="space-y-3" role="radiogroup" aria-label="Payment method">
          {/* Cash on Delivery */}
          <label
            onClick={() => onChange("cod")}
            className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
              data.method === "cod"
                ? "border-ibd-navy bg-ibd-navy/5"
                : "border-gray-100 hover:border-gray-200"
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                data.method === "cod" ? "border-ibd-navy" : "border-gray-300"
              }`}
            >
              {data.method === "cod" && <div className="w-2.5 h-2.5 rounded-full bg-ibd-navy" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="font-body font-bold text-sm text-ibd-dark">Cash on Delivery</span>
                <span className="font-body text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  Available
                </span>
              </div>
              <p className="font-body text-xs text-gray-500">
                Pay with cash when your order is delivered to your doorstep
              </p>
            </div>
          </label>

          {/* Bank Transfer — active (Spec 039) */}
          <label
            onClick={() => onChange("bank_transfer")}
            className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
              isBankTransfer
                ? "border-ibd-navy bg-ibd-navy/5"
                : "border-gray-100 hover:border-gray-200"
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                isBankTransfer ? "border-ibd-navy" : "border-gray-300"
              }`}
            >
              {isBankTransfer && <div className="w-2.5 h-2.5 rounded-full bg-ibd-navy" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="font-body font-bold text-sm text-ibd-dark">
                  Bank Transfer (Bank / Mobile Wallet)
                </span>
                <span className="font-body text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  Available
                </span>
              </div>
              <p className="font-body text-xs text-gray-500">
                Transfer to our bank account or a mobile wallet, upload the receipt, and we&apos;ll
                verify your payment within 24 hours
              </p>
            </div>
          </label>

          {/* Pay Online — embedded XPay element (Spec 041 §2.2).
              Hidden when the gateway is disabled or the config call failed (§8.2),
              but *disabled rather than hidden* while the breaker is open: the
              customer should see why the option is gone and switch method, not
              wonder whether they imagined it.

              A **real** radio input drives the choice (§9): a click-only div leaves
              keyboard users unable to pick a payment method at all, and announces
              nothing to a screen reader. It is visually hidden because the card is
              the skin, and `aria-disabled` (not `disabled`) keeps it focusable so the
              reason can still be read out via `aria-describedby` (§9). */}
          {showXpay && (
            <label
              className={`flex items-start gap-3 p-4 rounded-xl border-2 transition-all duration-200 ${
                gatewayUnavailable
                  ? "border-gray-100 bg-gray-50 cursor-not-allowed"
                  : isXpay
                    ? "border-ibd-navy bg-ibd-navy/5 cursor-pointer"
                    : "border-gray-100 hover:border-gray-200 cursor-pointer"
              }`}
            >
              <input
                type="radio"
                name="payment-method"
                value="xpay"
                className="sr-only"
                checked={isXpay}
                aria-disabled={gatewayUnavailable}
                aria-describedby={gatewayUnavailable ? XPAY_UNAVAILABLE_REASON_ID : undefined}
                onChange={() => {
                  if (!gatewayUnavailable) onChange("xpay");
                }}
              />
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                  isXpay ? "border-ibd-navy" : "border-gray-300"
                }`}
              >
                {isXpay && <div className="w-2.5 h-2.5 rounded-full bg-ibd-navy" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-body font-bold text-sm text-ibd-dark flex items-center gap-2">
                    <PaymentIcons />
                    Pay Online (Card / Wallet)
                  </span>
                  <span
                    className={`shrink-0 font-body text-xs px-2 py-0.5 rounded-full ${
                      gatewayUnavailable
                        ? "text-gray-500 bg-gray-100"
                        : "text-green-600 bg-green-50"
                    }`}
                  >
                    {gatewayUnavailable ? "Temporarily unavailable" : "Recommended"}
                  </span>
                </div>
                <p className="font-body text-xs text-gray-500">
                  Pay securely by card or wallet — you won&apos;t leave this page.
                </p>
                {gatewayUnavailable && (
                  <p
                    id={XPAY_UNAVAILABLE_REASON_ID}
                    className="font-body text-xs text-amber-700 mt-1.5"
                    role="alert"
                  >
                    {XPAY_MESSAGES.GATEWAY_UNAVAILABLE}
                  </p>
                )}
              </div>
            </label>
          )}
        </div>

        {/* COD Notice */}
        {data.method === "cod" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg"
          >
            <div className="flex items-start gap-2">
              <svg
                className="w-4 h-4 text-blue-600 shrink-0 mt-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <p className="font-body text-xs font-bold text-blue-900 mb-0.5">
                  Payment on Delivery
                </p>
                <p className="font-body text-xs text-blue-700">
                  Please keep the exact amount ready. Our delivery partner will collect payment when
                  your order arrives.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Pay Online notice — what happens next, so choosing it is not a leap of faith.
            Deliberately promises nothing about the card form here: the element only
            mounts after the order is created, and the customer stays on this page. */}
        {isXpay && !gatewayUnavailable && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg"
          >
            <div className="flex items-start gap-2">
              <svg
                className="w-4 h-4 text-blue-600 shrink-0 mt-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <p className="font-body text-xs font-bold text-blue-900 mb-0.5">Pay Online</p>
                <p className="font-body text-xs text-blue-700">
                  Continue to review and we&apos;ll create your order first — you&apos;ll enter your
                  card or wallet details on the next screen and never leave this page. Nothing is
                  charged until you confirm.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Bank Transfer panel — expands when selected */}
        {isBankTransfer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="overflow-hidden"
          >
            <div className="mt-5 pt-5 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left: Account Selection + Details */}
              <div>
                <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-3">
                  Select Account
                </h3>

                {loadingAccounts && !accounts && (
                  <SkeletonRegion label="Loading payment methods" className="space-y-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-14 w-full rounded-xl bg-gray-100" />
                    ))}
                  </SkeletonRegion>
                )}

                {accountsError && (
                  <div className="p-3 bg-red-50 border border-red-100 rounded-xl mb-3" role="alert">
                    <p className="font-body text-xs text-red-600">{accountsError}</p>
                    <button
                      type="button"
                      onClick={retryFetchAccounts}
                      className="font-body text-xs font-bold text-ibd-navy underline mt-1"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {accounts && configuredAccounts.length === 0 && (
                  <div
                    className="p-3 bg-amber-50 border border-amber-100 rounded-xl mb-3"
                    role="alert"
                  >
                    <p className="font-body text-xs text-amber-700">
                      No payment accounts are configured yet. Please try again later or contact
                      support.
                    </p>
                    <button
                      type="button"
                      onClick={retryFetchAccounts}
                      className="font-body text-xs font-bold text-ibd-navy underline mt-1"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {accounts && (
                  <>
                    <div className="space-y-2 mb-4">
                      {configuredAccounts.map((option) => {
                        const number = getAccountNumber(option.value);
                        const selected = data.account === option.value;
                        return (
                          <label
                            key={option.value}
                            onClick={() => onAccountChange(option.value)}
                            className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                              selected
                                ? "border-ibd-navy bg-ibd-navy/5"
                                : "border-gray-100 hover:border-gray-200"
                            }`}
                          >
                            <div
                              className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                                selected ? "border-ibd-navy" : "border-gray-300"
                              }`}
                            >
                              {selected && <div className="w-2 h-2 rounded-full bg-ibd-navy" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-body font-bold text-sm text-ibd-dark">
                                {option.label}
                              </p>
                              <p className="font-body text-xs text-gray-400 truncate">
                                {number
                                  ? revealed[option.value]
                                    ? number
                                    : maskNumber(number)
                                  : option.description}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {/* Selected Account Details */}
                    {data.account && getAccountNumber(data.account) ? (
                      <div className="p-4 bg-ibd-cream/50 rounded-xl border border-gray-100">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-body font-bold text-xs uppercase tracking-widest text-gray-500">
                            Account Details
                          </h4>
                          <button
                            type="button"
                            onClick={() => toggleReveal(data.account!)}
                            className="font-body text-xs font-bold text-ibd-navy hover:text-ibd-dark"
                          >
                            {revealed[data.account] ? "Hide" : "Reveal"}
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {data.account === "bank" && (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-body text-xs text-gray-400">Bank</p>
                                  <p className="font-body font-bold text-sm text-ibd-dark truncate">
                                    {accounts.bank.name}
                                  </p>
                                </div>
                                <CopyButton value={accounts.bank.name} label="bank name" />
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-body text-xs text-gray-400">Account Title</p>
                                  <p className="font-body font-bold text-sm text-ibd-dark truncate">
                                    {accounts.bank.title}
                                  </p>
                                </div>
                                <CopyButton value={accounts.bank.title} label="account title" />
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-body text-xs text-gray-400">Account Number</p>
                                  <p className="font-body font-bold text-sm text-ibd-dark truncate">
                                    {revealed[data.account]
                                      ? accounts.bank.accountNumber
                                      : maskNumber(accounts.bank.accountNumber)}
                                  </p>
                                </div>
                                <CopyButton
                                  value={accounts.bank.accountNumber}
                                  label="account number"
                                />
                              </div>
                              {accounts.bank.branch && (
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-body text-xs text-gray-400">Branch</p>
                                    <p className="font-body font-bold text-sm text-ibd-dark truncate">
                                      {accounts.bank.branch}
                                    </p>
                                  </div>
                                  <CopyButton value={accounts.bank.branch} label="branch" />
                                </div>
                              )}
                            </>
                          )}

                          {data.account !== "bank" && (
                            <>
                              {/* Wallet holder title — same account holder as the bank account */}
                              {accounts.bank.title && (
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-body text-xs text-gray-400">Account Title</p>
                                    <p className="font-body font-bold text-sm text-ibd-dark truncate">
                                      {accounts.bank.title}
                                    </p>
                                  </div>
                                  <CopyButton value={accounts.bank.title} label="account title" />
                                </div>
                              )}
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-body text-xs text-gray-400">Wallet Number</p>
                                  <p className="font-body font-bold text-sm text-ibd-dark truncate">
                                    {revealed[data.account]
                                      ? accounts.wallets[data.account]
                                      : maskNumber(accounts.wallets[data.account] ?? "")}
                                  </p>
                                </div>
                                <CopyButton
                                  value={accounts.wallets[data.account] ?? ""}
                                  label="wallet number"
                                />
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="font-body text-xs text-gray-400">
                        Select an account above to see the transfer details.
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Right: Amount + Receipt Upload */}
              <div>
                {/* Amount to transfer — the exact amount the customer must transfer */}
                <div className="p-4 bg-ibd-navy rounded-xl text-white mb-4">
                  <p className="font-body text-xs uppercase tracking-widest text-white/60 mb-1">
                    Amount to Transfer
                  </p>
                  <p className="font-heading text-2xl md:text-3xl">{formatRs(total)}</p>
                  <p className="font-body text-xs text-white/60 mt-1">
                    Transfer this exact amount to the selected account
                  </p>
                </div>

                {/* Honeypot (Spec 039 — hidden field, included with submissions) */}
                <input
                  type="text"
                  name="_honeypot"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="sr-only"
                  onChange={(e) => setHoneypot(e.target.value)}
                />

                {/* Receipt upload — gated until an account is selected so the
                    customer always knows where to send the money first */}
                {!data.account || !getAccountNumber(data.account) ? (
                  <div className="p-6 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl text-center">
                    <svg
                      className="w-8 h-8 mx-auto text-gray-400 mb-2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75M6.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                      />
                    </svg>
                    <p className="font-body font-bold text-sm text-ibd-dark">
                      Select an account first
                    </p>
                    <p className="font-body text-xs text-gray-400 mt-1">
                      Pick a bank account or mobile wallet on the left to see the transfer details.
                      Once you&apos;ve made the transfer, upload your receipt here.
                    </p>
                  </div>
                ) : (
                  <ReceiptUpload
                    receiptToken={receipt?.token ?? null}
                    onUploadSuccess={onReceiptUpload}
                    onRemove={onReceiptRemove}
                    uploading={false}
                  />
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onBack}
          className="px-6 py-3 bg-gray-100 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all flex items-center gap-2"
        >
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
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
          Back to Shipping
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onNext}
          disabled={!canContinue}
          className={`px-8 py-3 font-body font-bold text-sm rounded-xl transition-all flex items-center gap-2 ${
            canContinue
              ? "bg-ibd-navy text-white hover:bg-ibd-navy/90"
              : "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          Review Order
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
        </motion.button>
      </div>

      {/* Gate hint — bank transfer requires an uploaded receipt */}
      {isBankTransfer && !canContinue && (
        <p className="font-body text-xs text-gray-400 text-center -mt-2">
          Upload your transfer receipt above to continue to review.
        </p>
      )}
    </motion.div>
  );
}
