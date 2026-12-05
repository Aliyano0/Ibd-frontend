/**
 * Requests that get no answer (spec 061). A server action is a request from the browser: with the connection down, or
 * an answer that is not the action's, the call rejects instead of returning `success: false`.
 */

/** Admin screens. The change may have been saved before the answer was lost, so the advice is to look first. */
export const ADMIN_NO_ANSWER =
  "No answer from the server. Check your connection, and refresh to see what was saved before trying again.";

/** Admin screens, when something could not be read */
export const LOAD_NO_ANSWER = "No answer from the server. Check your connection and try again.";

/**
 * Place Order. The order may have reached the shop. Pressing the button again with nothing changed sends the same
 * idempotency key, so the backend returns that order instead of making a second one (spec 050 §3).
 */
export const ORDER_NO_ANSWER =
  "We lost the connection while placing your order. Check your internet, then press Try Again without changing anything. Your order will not be placed twice.";

/** The failure answer a server action gives, with `message` saying why there is none */
export interface NoAnswer {
  success: false;
  message: string;
  data?: undefined;
  error?: { code: string; message: string; details?: unknown };
  fieldErrors?: undefined;
}

/** The action's own answer, or a failure answer when there is none: the caller's failure branch then covers both. */
export function answered<T>(call: Promise<T>, message = ADMIN_NO_ANSWER): Promise<T | NoAnswer> {
  return call.catch((error: unknown) => {
    console.error("No answer from a server action:", error);
    return { success: false, message, error: { code: "NETWORK_ERROR", message } };
  });
}
