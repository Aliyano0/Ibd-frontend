import type { XpayConfigResponse } from "@/types/api";

/**
 * Homepage "Pay online, safely" section (spec 047). Whether it appears at all is the owner's switch,
 * `NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS` (lib/features.ts). This module only decides which methods to name.
 */
export interface OnlineMethod {
  value: string;
  label: string;
  /** Wording inside a sentence: "Pay by debit or credit card or JazzCash" */
  phrase: string;
  hint: string;
}

/** Methods the section knows how to describe; anything else the gateway offers is simply not advertised. */
const KNOWN: Record<string, Omit<OnlineMethod, "value">> = {
  card: {
    label: "Debit & credit cards",
    phrase: "debit or credit card",
    hint: "Visa, Mastercard and other bank cards",
  },
  jazzcash: { label: "JazzCash", phrase: "JazzCash", hint: "Pay from your JazzCash wallet" },
  easypaisa: { label: "Easypaisa", phrase: "Easypaisa", hint: "Pay from your Easypaisa wallet" },
  googlepay: { label: "Google Pay", phrase: "Google Pay", hint: "Pay with Google Pay" },
};

/** Cards first, then wallets, in a stable order whatever order the backend lists them in. */
const ORDER = ["card", "jazzcash", "easypaisa", "googlepay"];

/** What the owner asked the section to say when the backend does not report its own list. */
const DEFAULT_METHODS = ["card", "jazzcash"];

const toMethods = (values: string[]): OnlineMethod[] =>
  ORDER.filter((m) => values.includes(m) && KNOWN[m]).map((value) => ({ value, ...KNOWN[value]! }));

/**
 * Methods to name in the section: the ones the backend says are on when online payment is enabled and reachable,
 * otherwise (switch on but no usable answer) cards and JazzCash — the owner's wording. Never empty.
 */
export function onlineMethodsToShow(
  config: Pick<XpayConfigResponse, "enabled" | "unavailable" | "methods"> | null | undefined,
): OnlineMethod[] {
  const fromBackend =
    config && config.enabled && !config.unavailable ? toMethods(config.methods ?? []) : [];
  return fromBackend.length > 0 ? fromBackend : toMethods(DEFAULT_METHODS);
}
