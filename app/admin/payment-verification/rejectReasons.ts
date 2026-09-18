/**
 * Quick-select rejection reasons for bank-transfer payments (spec 039 · TC-038).
 *
 * Shared deliberately: the verification dashboard's receipt viewer and the admin
 * orders table must offer the same four reasons, and the value chosen is what
 * gets stored on the Payment record and emailed to the customer.
 */
export const REJECT_QUICK_REASONS = [
  'Incorrect amount',
  'Receipt not clear',
  'Wrong account',
  'Transaction not found',
] as const;
