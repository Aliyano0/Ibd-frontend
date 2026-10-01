/**
 * Ambient declaration for the XPay Web SDK **v5** global (spec 041 §3.4, §6.1).
 *
 * The SDK ships as a plain `<script>` that puts a `XPay` class on `window`, with
 * no npm type definitions. Declaring just the surface we call keeps the SDK
 * untyped in general but *checked* at every call site: a positional
 * `confirmPayment` (the v4 form v5 removed) or a misspelled element option
 * becomes a compile error instead of a runtime no-op.
 *
 * Every signature here is pinned to the official docs (spec 041 §4.6):
 *
 *  - v5 corrects the class name to **`XPay`** (v4 was `Xpay`).
 *  - The constructor takes **one options object**; `hmacSecret` was removed in v5
 *    and must never be passed — the API signature secret stays server-side.
 *  - `element(selector, options)` takes the `paymentMethods` option; **omitting
 *    it renders every method configured for the merchant**, which is why the
 *    panel always passes an explicit list.
 *  - `confirmPayment` takes **one options object** (v4's four positional
 *    arguments are explicitly not to be used in a v5 integration).
 */

export interface XPayInitOptions {
  publishableKey: string;
  accountId: string;
  /**
   * Only when the integration needs PaymentIntent-specific BIN discount results
   * (spec 041 §4.6). We read discounts from our own order total, so this is left
   * unset — passing it unnecessarily couples element init to intent creation,
   * which our ordering deliberately avoids.
   */
  piClientSecret?: string;
}

/**
 * The readiness/validation signal.
 *
 * Read against the live v5 artefact (`js.xstak.com/v5/xpay.js`), readiness is **not** a
 * callback we pass in and the SDK calls back: the element's iframe `postMessage`s
 * `{ event: 'xpay-ready' | 'iframeLoaded', domNode, height, … }` to the page, and that is
 * the message the SDK itself hides its skeleton overlay on. `XPayElementMount` observes
 * it (origin- and source-checked) and reads this payload.
 *
 * The payload carries no confirmed validity flag — the docs describe the *meaning*
 * ("all required payment fields contain valid input and the customer can submit"), which
 * is why `interpretReadinessEvent` accepts the plausible flag names and falls back to the
 * message itself as the signal. Spec 041 FE-Q4 is closed by that evidence, not by a guess.
 *
 * It is explicitly **not** a payment result: the docs say to keep calling
 * `confirmPayment()` and reconcile via the webhook.
 */
export interface XPayReadinessEvent {
  /** The iframe's event name (`xpay-ready`, `iframeLoaded`, `height`, …) */
  event?: string;
  /** The selector the element was mounted on — echoed back by the iframe */
  domNode?: string;
  /** Height the element wants to occupy, in px (`height` messages) */
  height?: number;
  /** Most likely shape (mirrors the `valid` naming in the v4 option docs) */
  valid?: boolean;
  isValid?: boolean;
  complete?: boolean;
  [key: string]: unknown;
}

/**
 * Options for `element(selector, options)`.
 *
 * **Everything in here must survive `structuredClone`.** The v5 artefact merges these
 * options into the object it `postMessage`s into its own iframe
 * (`{ event: 'xpay-init', config: { ...options, … } }`), so a value that cannot be
 * structured-cloned — most importantly a **function** — makes that `postMessage` throw
 * `DataCloneError` inside the iframe's `load` handler. The element then never
 * initialises: no card fields, the SDK's skeleton overlay shimmers forever, and Pay Now
 * stays disabled. There is therefore deliberately **no `onReady` here**; the artefact has
 * no element-level callback of that name (only the static `XPay.onReady`, which calls
 * `window.xpayIsReady`).
 */
export interface XPayElementOptions {
  /**
   * SDK method values (`'card' | 'jazzcash' | 'easypaisa' | 'googlepay' |
   * 'bnpl' | 'rtp' | 'dqr'`). Omit to render everything the merchant has
   * configured — we never omit it, so the element matches the toggle exactly.
   */
  paymentMethods?: string[];
  /** Field-level presentation (placeholder/label), v4-compatible */
  fields?: Record<string, { placeholder?: string; label?: string }>;
  /** CSS-in-JS hooks for the element's own classes (`.input`, `.label`, …) */
  style?: Record<string, Record<string, string>>;
  /** Replace the container's contents on re-mount */
  override?: boolean;
}

export interface XPayConfirmOptions {
  /** SDK value for the method being confirmed — `'card' | 'jazzcash' | …` */
  paymentMethodType: string;
  clientSecret: string;
  /** The docs require a customer name */
  customer: { name: string };
  encryptionKey: string;
}

/**
 * `confirmPayment` result. `error: false` means **submitted**, not paid — the
 * webhook/reconciliation is authoritative (§4.4), so the panel moves to
 * `confirming` rather than declaring success.
 */
export interface XPayConfirmResult {
  error: boolean;
  message: string;
}

export interface XPayInstance {
  element(selector: string, options?: XPayElementOptions): unknown;
  confirmPayment(options: XPayConfirmOptions): Promise<XPayConfirmResult>;
}

export interface XPayConstructor {
  new (options: XPayInitOptions): XPayInstance;
}

declare global {
  interface Window {
    /** Present only after the lazy SDK load succeeds (spec 041 §4.1) */
    XPay?: XPayConstructor;
    /**
     * The SDK's own readiness hook: the artefact's **static** `XPay.onReady` calls
     * `window.xpayIsReady` when it is defined. The current builds never invoke it (we
     * verified that against the artefact), but defining it is free and means a build that
     * does invoke it works without a change in `XPayElementMount`.
     */
    xpayIsReady?: () => void;
  }
}
