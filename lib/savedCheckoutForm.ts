import { getBrowserStorage, removeSaved } from "@/lib/browserStorage";

/** Where a guest's unfinished checkout form is kept in their browser, so a refresh does not lose the address */
export const CHECKOUT_FORM_KEY = "checkout-form";

/** The form as it may be saved: never with the password a guest chose for a new account */
export const withoutPassword = <T extends { guest: { password: string; honeypot: string } }>(
  form: T,
): T => ({ ...form, guest: { ...form.guest, password: "", honeypot: "" } });

/**
 * Forms saved before 2026-12-25 can hold a password as plain text, and stay in the browser when the order was never
 * placed. Called on every page, so it goes on the next visit and not only at the next checkout. Browser only.
 */
export function purgeSavedGuestPassword(): void {
  const storage = getBrowserStorage();
  const saved = storage.getItem(CHECKOUT_FORM_KEY);
  if (typeof saved !== "string") return;
  try {
    const form = JSON.parse(saved);
    if (!form?.guest?.password) return;
    // Removed first: a full storage may refuse the new copy, and the password must go either way
    removeSaved(CHECKOUT_FORM_KEY);
    storage.setItem(CHECKOUT_FORM_KEY, JSON.stringify(withoutPassword(form)));
  } catch {
    // Not readable, so it is no use to the checkout and may still hold the password
    removeSaved(CHECKOUT_FORM_KEY);
  }
}
