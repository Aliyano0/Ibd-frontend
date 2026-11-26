/**
 * Price and number formatting — the single place a rupee amount is turned into text.
 *
 * Why Intl.NumberFormat with an explicit locale: the old hand-rolled grouping existed because a bare
 * `toLocaleString()` takes the locale of whichever side renders (Node on the server, the visitor's browser),
 * and the two disagree, which shows up as a hydration mismatch. A fixed locale removes that: every
 * runtime formats the same text. (Locale data ships with Node 24 and every current browser.)
 *
 * Grouping: international thousands — 1,234,567 — through the `en-PK` locale (the owner's choice: catalogue
 * prices are well below one lakh, where thousands and lakh grouping print the same text anyway). The order
 * emails the backend sends use the same locale. To group in lakhs (12,34,567) instead, change PRICE_LOCALE
 * below to "en-IN" and update the pinned expectations in tests/unit/currency.test.ts — nothing else needs to
 * change.
 *
 * Output rules (unchanged from the old formatRs): whole rupees carry no decimals ("Rs. 1,200"); paisa
 * appear, always as two digits, only when present ("Rs. 99.50"). Negative amounts read "-Rs. 500".
 */
export const PRICE_LOCALE = "en-PK";

/** The prefix every storefront price carries. */
export const PRICE_PREFIX = "Rs.";

const WHOLE = new Intl.NumberFormat(PRICE_LOCALE, { maximumFractionDigits: 0 });
const WITH_PAISA = new Intl.NumberFormat(PRICE_LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** What the API sends for money: a number, or a decimal string such as "950.00". */
export type MoneyInput = number | string | null | undefined;

/** The amount as a number, or null when it is missing or not a finite number. */
function toAmount(amount: MoneyInput): number | null {
  if (amount === null || amount === undefined || amount === "") return null;
  const n = Number(amount);
  return Number.isFinite(n) ? n : null;
}

/** "1,200" / "1,234,567" / "99.50" — the grouped number without a currency prefix or sign. */
export function formatNumber(amount: MoneyInput): string {
  const n = toAmount(amount);
  if (n === null) return "0";
  // Round to paisa first, so 99.999 cannot print as "100.00" next to a total that says 100.
  const paisa = Math.round(Math.abs(n) * 100);
  return paisa % 100 === 0 ? WHOLE.format(paisa / 100) : WITH_PAISA.format(paisa / 100);
}

/** "Rs. 1,200", "Rs. 99.50", "-Rs. 500"; "Rs. 0" for a missing or non-numeric amount. */
export function formatPrice(amount: MoneyInput): string {
  const n = toAmount(amount);
  if (n === null) return `${PRICE_PREFIX} 0`;
  const sign = n < 0 && Math.round(Math.abs(n) * 100) > 0 ? "-" : "";
  return `${sign}${PRICE_PREFIX} ${formatNumber(n)}`;
}
