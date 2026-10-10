/**
 * Shop details shown on the homepage and footer (spec 043). Single source of truth —
 * matches the About page and the structured data.
 */
export const STORE = {
  name: "Iqbal Book Depot",
  foundedYear: 1975,
  addressLines: ["QTR 43/1 4/D Landhi 6, Karachi", "Sindh 75160, Pakistan"],
  hours: ["Mon – Sun: 10am – 10pm", "Friday: 12pm – 6pm"],
  phoneDisplay: "+92 333 2359864",
  phoneTel: "+923332359864",
  email: "info@iqbalbookdepot.com",
} as const;

/** Whole years the shop has been trading. */
export function yearsInBusiness(now: Date = new Date()): number {
  return now.getFullYear() - STORE.foundedYear;
}
