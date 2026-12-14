/**
 * Draft order hook (Spec 039 - Feature 8: Abandoned Checkout Recovery)
 *
 * Saving:
 *  - When the customer reaches the payment step (all checkout data is complete)
 *    the draft is saved/updated via POST /api/orders/draft - debounced 3s after
 *    any payment-step change.
 *  - On `beforeunload` / visibility change the latest payload is flushed with
 *    `navigator.sendBeacon('/api/checkout/draft')` (same-origin route handler -
 *    server action, so CSRF cookies are forwarded for guests).
 *
 * Resuming (/checkout?resume={token}):
 *  - A checkout saved on an account is restored only for that account. A signed-out shopper signs in first, or
 *    chooses to continue as a guest (the checkout then becomes a guest's); another account has to sign out.
 *  - Saves send the token back, so the link keeps working after a reload (spec 055 §20).
 *  - GET /api/orders/draft/:token - prefill payload + server revalidated totals
 *    + change report. 404/410 - "link expired" state for the banner.
 *  - The cart is rebuilt so it mirrors the revalidated snapshot exactly
 *    (out-of-stock items removed, changed prices/quantities updated), and for a
 *    signed-in shopper so is the account's cart (lib/accountCart).
 *  - Receipt upload state is NEVER restored - a fresh receipt is required
 *    after resume (token validity - 24h).
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatRs } from "@/lib/shipping";
import { readableProvince } from "@/lib/deliveryRegions";
import { useCartStore, type CartItem, type CartKit } from "@/store/useCartStore";
import { cartKitKey, kitRequests } from "@/lib/cartKits";
import { cartLineKey } from "@/lib/cartLines";
import { cartTurn, matchAccountCart } from "@/lib/accountCart";
import { continueDraftAsGuest, saveDraftOrder, resumeDraftOrder } from "@/app/actions/draftOrders";
import { thrownFields } from "@/lib/errors";
import { getProductById } from "@/app/actions/products";
import { normalizePhone } from "@/lib/validators/checkout";
import { getRateLimitMessage } from "@/lib/errors";
import { logger } from "../utils/logger";
import type { CheckoutFormData, CheckoutStep, ShippingFormData, BillingFormData } from "../types";
import type { CreateDraftOrderData, DraftResumeResponse, OrderAddress, Product } from "@/types/api";

/** How long the payment step must be idle before the draft is saved */
const DRAFT_DEBOUNCE_MS = 3000;

export type ResumeStatus =
  | "idle"
  | "loading"
  | "ready"
  | "expired"
  | "empty"
  /** The shop did not answer: the link is still good */
  | "failed"
  /** An account's checkout, and nobody is signed in */
  | "sign_in"
  /** An account's checkout, and a different account is signed in */
  | "other_account";

/** Human-readable notice rendered in the resume banner */
export interface ResumeNotice {
  kind: "price" | "stock" | "unavailable" | "promo" | "shipping" | "cart";
  message: string;
}

/** Form patch the customer's checkout applies after a successful resume */
export interface ResumeFormPatch {
  shipping: Partial<ShippingFormData>;
  billing: BillingFormData | null;
  useSeparateBilling: boolean;
  payment: {
    method: "cod" | "bank_transfer";
    account: CheckoutFormData["payment"]["account"];
  };
  shippingMethodId: string | null;
}

interface DraftTotals {
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
}

interface UseDraftOrderParams {
  /** `?resume=` value from the URL (null when starting fresh) */
  resumeToken: string | null;
  step: CheckoutStep;
  formData: CheckoutFormData;
  totals: DraftTotals;
  /** The code the server applied to the basket (from the quote); null when none */
  appliedPromoCode: string | null;
  isAuthenticated: boolean;
  /** The signed-in account's email, to tell whose saved checkout a link points at */
  accountEmail?: string | null;
  /** True until it is known whether the shopper is signed in: a restore waits for that */
  isSessionLoading?: boolean;
  /** Guest CSRF token/signature (forwarded to the draft endpoint) */
  csrfToken: string | null;
  csrfSignature: string | null;
  /** False once the order is placed / while redirecting */
  enabled: boolean;
}

export function useDraftOrder({
  resumeToken,
  step,
  formData,
  totals,
  appliedPromoCode,
  isAuthenticated,
  accountEmail = null,
  isSessionLoading = false,
  csrfToken,
  csrfSignature,
  enabled,
}: UseDraftOrderParams) {
  const [resumeStatus, setResumeStatus] = useState<ResumeStatus>(resumeToken ? "loading" : "idle");
  const [resumeMessage, setResumeMessage] = useState<string | null>(null);
  const [resumePatch, setResumePatch] = useState<ResumeFormPatch | null>(null);
  const [resumeNotices, setResumeNotices] = useState<ResumeNotice[]>([]);

  // Latest payload / enabled flag for the unload listeners (registered once)
  const payloadRef = useRef<CreateDraftOrderData | null>(null);
  const enabledRef = useRef(enabled);
  const csrfRef = useRef<{ token: string | null; signature: string | null }>({
    token: csrfToken,
    signature: csrfSignature,
  });
  const savedSignatureRef = useRef<string | null>(null);
  // Signature already handed to the sendBeacon flush below — repeated tab
  // switches would otherwise re-save an unchanged draft and burn the draft rate
  // limit for nothing (spec 039 · TC-044/TC-045).
  const flushedSignatureRef = useRef<string | null>(null);

  const signedInRef = useRef(isAuthenticated);
  // eslint-disable-next-line react-hooks/refs -- latest value for the restore, which reads it after its request
  signedInRef.current = isAuthenticated;
  const accountEmailRef = useRef(accountEmail);
  // eslint-disable-next-line react-hooks/refs -- latest value for the restore, which reads it after its request
  accountEmailRef.current = accountEmail;
  /** Who was looking when an account's checkout was held back: a change of viewer tries again */
  const heldFromRef = useRef<string | null>(null);

  const [guestPending, setGuestPending] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);

  const held = resumeStatus === "sign_in" || resumeStatus === "other_account";

  // eslint-disable-next-line react-hooks/refs -- latest value for the delayed and page-hide saves, which read it later
  enabledRef.current = enabled;
  // eslint-disable-next-line react-hooks/refs -- latest value for the page-hide save, which reads it later
  csrfRef.current = { token: csrfToken, signature: csrfSignature };

  // --- Payload ----------------------------------------------------------

  // Nothing is saved while an account's checkout is held back: what is on screen is not that checkout
  const saving = enabled && !(resumeToken && held);
  const payload = saving
    ? buildDraftPayload(
        formData,
        totals,
        useCartStore.getState().items,
        useCartStore.getState().kits,
        isAuthenticated,
        appliedPromoCode,
        resumeToken,
      )
    : null;
  // eslint-disable-next-line react-hooks/refs -- latest value for the page-hide save, which reads it later
  payloadRef.current = payload;

  // --- Resume -----------------------------------------------------------

  const resume = useCallback(async (token: string) => {
    setResumeStatus("loading");
    setResumeMessage(null);
    // The prices the shopper last saw: the sign-in merge, which goes first, brings in today's
    const seen = useCartStore.getState().items;

    const response = await resumeDraftOrder(token);

    if (!response.success || !response.data) {
      setResumeStatus(response.expired ? "expired" : "empty");
      // Spec 050 §2: saved-checkout reads are limited per IP; show the wait.
      setResumeMessage(
        response.error?.code === "RATE_LIMIT_EXCEEDED"
          ? getRateLimitMessage(response.error.details)
          : (response.message ?? "We could not restore this checkout."),
      );
      return;
    }

    const draft = response.data;
    // An account's checkout goes only to that account. Restored signed out it would silently place a guest order
    // and stay on the account; restored into another account it would be ordered as theirs.
    if (draft.draftOrder.accountCheckout) {
      const signedIn = signedInRef.current;
      const mine = accountEmailRef.current;
      const theirs = draft.draftOrder.email;
      const otherAccount =
        signedIn && !!mine && !!theirs && mine.toLowerCase() !== theirs.toLowerCase();
      if (!signedIn || otherAccount) {
        heldFromRef.current = viewerKey(signedIn, mine);
        setResumeStatus(otherAccount ? "other_account" : "sign_in");
        return;
      }
    }

    const { notices } = await cartTurn(() => reconcileCart(draft, seen, signedInRef.current));

    // The saved code goes back in the cart; the basket quote decides whether it still works (spec 054 FE 4b).
    // A code that no longer works is dropped with its reason, like one typed by hand.
    useCartStore.getState().setPromoCode(draft.draftOrder.promoCode ?? null);

    setResumeNotices(collectNotices(draft, notices));
    setResumePatch({
      shipping: {
        ...addressToShippingForm(draft.draftOrder.shippingAddress),
        // An address has no email and the order needs one. Without it, keep whatever the form already holds.
        ...(draft.draftOrder.email ? { email: draft.draftOrder.email } : {}),
      },
      billing: draft.draftOrder.billingAddress
        ? (addressToBillingForm(draft.draftOrder.billingAddress) as BillingFormData)
        : null,
      payment: {
        method: draft.draftOrder.paymentMethod === "BANK_TRANSFER" ? "bank_transfer" : "cod",
        account: draft.draftOrder.paymentAccountSelected,
      },
      useSeparateBilling: addressesDiffer(
        draft.draftOrder.shippingAddress,
        draft.draftOrder.billingAddress,
      ),
      shippingMethodId: draft.draftOrder.shippingMethodId,
    });

    if (draft.revalidated.items.length === 0 && useCartStore.getState().kits.length === 0) {
      // Every item (and kit) went out of stock - nothing left to restore
      setResumeStatus("empty");
      setResumeMessage("All items in this checkout are no longer available.");
      return;
    }

    setResumeStatus("ready");
    logger.info("Draft checkout resumed", { items: draft.revalidated.items.length });
  }, []);

  /** A request got no answer: the link is still good, and loading the page again retries it */
  const restoreFailed = useCallback((error: unknown) => {
    logger.warn("Checkout restore failed", { message: thrownFields(error).message });
    setResumeStatus("failed");
  }, []);

  useEffect(() => {
    if (resumeToken && !isSessionLoading) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resumes the draft named in the address
      resume(resumeToken).catch(restoreFailed);
    }
  }, [resumeToken, isSessionLoading, resume, restoreFailed]);

  // Signed in or out since it was held back (the session can also arrive a moment after the page)
  const viewer = viewerKey(isAuthenticated, accountEmail);
  useEffect(() => {
    if (held && resumeToken && viewer !== heldFromRef.current) {
      resume(resumeToken).catch(restoreFailed);
    }
  }, [held, viewer, resumeToken, resume, restoreFailed]);

  const continueAsGuest = useCallback(async () => {
    if (!resumeToken) return;
    setGuestPending(true);
    setGuestError(null);
    const response = await continueDraftAsGuest(resumeToken).catch(() => null); // null: no answer
    if (response?.success) {
      await resume(resumeToken).catch(() => {
        // Already a guest's checkout; the button can be pressed again
        setResumeStatus("sign_in");
        setGuestError(NO_ANSWER);
      });
    } else if (!response) {
      setGuestError(NO_ANSWER);
    } else if (response.expired) {
      setResumeStatus("expired");
      setResumeMessage(response.message ?? "This checkout link has expired (links last 72 hours).");
    } else {
      setGuestError(
        response.error?.code === "RATE_LIMIT_EXCEEDED"
          ? getRateLimitMessage(response.error.details)
          : "We could not continue as a guest. Please try again.",
      );
    }
    setGuestPending(false);
  }, [resumeToken, resume]);

  // --- Debounced save (payment step onward) -----------------------------

  // `signature` captures the exact payload contents for change detection
  const signature = payload ? JSON.stringify(payload) : null;

  useEffect(() => {
    if (!enabled || !payload || !signature) return;
    if (step !== "payment" && step !== "review") return;
    // Skip when nothing changed since the last successful save
    if (signature === savedSignatureRef.current) return;

    const timer = setTimeout(async () => {
      // Saving is in the background: with no answer, the next change tries again
      const result = await saveDraftOrder(payload, csrfToken, csrfSignature).catch(() => null);
      if (result?.success) {
        savedSignatureRef.current = signature;
        logger.debug("Checkout draft saved");
      } else {
        logger.warn("Checkout draft save failed", { message: result?.message ?? "no answer" });
      }
    }, DRAFT_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [enabled, payload, signature, step, csrfToken, csrfSignature]);

  // --- Flush on unload / tab hidden (sendBeacon) ------------------------

  useEffect(() => {
    const flush = () => {
      const body = payloadRef.current;
      if (!body || !enabledRef.current) return;
      if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") return;

      // Nothing new since the last persisted (debounced) save or beacon — skip,
      // so switching tabs does not spend a draft save on an unchanged payload.
      const signature = JSON.stringify(body);
      if (signature === savedSignatureRef.current || signature === flushedSignatureRef.current) {
        return;
      }

      const blob = new Blob(
        [
          JSON.stringify({
            ...body,
            // sendBeacon cannot set headers — forward the guest CSRF pair in the
            // body so the route handler can attach it (guests need it)
            _csrfToken: csrfRef.current.token,
            _csrfSignature: csrfRef.current.signature,
          }),
        ],
        { type: "application/json" },
      );
      const queued = navigator.sendBeacon("/api/checkout/draft", blob);
      if (queued) {
        flushedSignatureRef.current = signature;
        logger.debug("Checkout draft flushed on exit");
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };

    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const dismissNotices = useCallback(() => setResumeNotices([]), []);

  return {
    resumeStatus,
    resumeMessage,
    resumePatch,
    resumeNotices,
    dismissNotices,
    continueAsGuest,
    guestPending,
    guestError,
  };
}

const viewerKey = (signedIn: boolean, email: string | null): string =>
  signedIn ? `account:${email ?? ""}` : "guest";

// --- Payload builder ----------------------------------------------------

/**
 * Build the draft payload sent to POST /api/orders/draft. Guests include the
 * guest email captured on the shipping step (identity for the draft upsert).
 * Returns null when there is nothing meaningful to save yet.
 */
function buildDraftPayload(
  formData: CheckoutFormData,
  totals: DraftTotals,
  cartItems: CartItem[],
  cartKits: CartKit[],
  isAuthenticated: boolean,
  promoCode: string | null,
  resumeToken: string | null,
): CreateDraftOrderData | null {
  if (cartItems.length === 0 && cartKits.length === 0) return null;
  if (!formData.shipping.fullName || !formData.shipping.address) return null;

  const shippingAddress = toOrderAddress(formData.shipping);
  const billingAddress =
    formData.useSeparateBilling && formData.billing
      ? toOrderAddress(formData.billing)
      : shippingAddress;

  return {
    ...(!isAuthenticated && formData.shipping.email ? { guestEmail: formData.shipping.email } : {}),
    shippingAddress,
    billingAddress,
    sameAsShipping: !formData.useSeparateBilling,
    items: cartItems.map((item) => ({
      productId: item.id,
      ...(item.variantId ? { variantId: item.variantId } : {}),
      quantity: item.quantity,
      ...(item.giftWrap ? { giftWrap: true, giftMessage: item.giftMessage || null } : {}),
    })),
    ...(cartKits.length > 0 ? { kits: kitRequests(cartKits) } : {}),
    paymentMethod: formData.payment.method === "bank_transfer" ? "BANK_TRANSFER" : "COD",
    ...(formData.payment.method === "bank_transfer" && formData.payment.account
      ? { paymentAccountSelected: formData.payment.account }
      : {}),
    subtotal: totals.subtotal,
    shippingCost: totals.shippingCost,
    discountAmount: totals.discount,
    total: totals.total,
    ...(promoCode ? { promoCode } : {}),
    ...(resumeToken ? { resumeToken } : {}),
    ...(formData.shippingMethodId ? { shippingMethodId: formData.shippingMethodId } : {}),
    _honeypot: formData.guest.honeypot,
  };
}

// --- Cart reconciliation (resume) ---------------------------------------

/**
 * Rebuild the local cart from the server's revalidated snapshot so it mirrors
 * exactly what the server will bill: out-of-stock/unavailable lines are dropped
 * and revalidated prices/quantities are applied. For a signed-in shopper the
 * account's cart is made to match (their order is built from it).
 */
async function reconcileCart(
  draft: DraftResumeResponse,
  seen: CartItem[],
  signedIn: boolean,
): Promise<{ notices: ResumeNotice[] }> {
  const notices: ResumeNotice[] = [];
  const cart = useCartStore.getState();
  const previous = cart.items;
  const previousKits = cart.kits;

  const productCache = new Map<string, Product | null>();
  const rebuilt: CartItem[] = [];

  for (const item of draft.revalidated.items) {
    const existing = previous.find(
      (line) => line.id === item.productId && (line.variantId ?? null) === item.variantId,
    );

    if (!item.available) {
      notices.push({
        kind: "stock",
        message: `${item.name} is now out of stock - it has been removed.`,
      });
      continue;
    }

    let product = productCache.get(item.productId);
    if (product === undefined) {
      const response = await getProductById(item.productId);
      product = response.success && response.data ? response.data : null;
      productCache.set(item.productId, product);
    }

    if (!product) {
      // Snapshot item no longer resolves - drop it defensively
      notices.push({
        kind: "unavailable",
        message: `${item.name} is no longer available - it has been removed.`,
      });
      continue;
    }

    const variant = item.variantId
      ? product.variants?.find((v) => v.id === item.variantId)
      : undefined;

    // Price change detection against the customer's last seen price
    const lastSeen =
      seen.find(
        (line) => line.id === item.productId && (line.variantId ?? null) === item.variantId,
      ) ?? existing;
    if (lastSeen && lastSeen.priceValue !== item.unitPrice) {
      notices.push({
        kind: "price",
        // The banner already labels it "Price updated"
        message: `${item.name} is now ${formatRs(item.unitPrice)}.`,
      });
    }

    rebuilt.push({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: formatRs(item.unitPrice),
      priceValue: item.unitPrice,
      image: product.images?.[0]?.url ?? "",
      category: product.categories?.[0]?.category?.name ?? "",
      quantity: item.quantity,
      ...(existing?.cartItemId ? { cartItemId: existing.cartItemId } : {}),
      ...(variant ? { variantId: variant.id, variantLabel: variant.name } : {}),
      // The server only reports a wrap as kept when the feature is still on and the product still allows it
      giftWrap: item.giftWrap === true,
      ...(item.giftWrap && item.giftMessage ? { giftMessage: item.giftMessage } : {}),
      giftWrapAvailable: product.giftWrapAvailable !== false,
    });
  }

  // Kits (spec 054 FE 5b): rebuilt from the saved kit list and today's figures. A kit that can no longer be
  // bought is dropped with its reason.
  const rebuiltKits: CartKit[] = [];
  const savedKits = draft.draftOrder.kits ?? [];
  const pricedKits = draft.revalidated.kits ?? [];
  for (const [index, saved] of savedKits.entries()) {
    const priced = pricedKits.find((k) => k.index === index && k.kitId === saved.kitId);
    const existing = previousKits.find(
      (k) => cartKitKey(k) === cartKitKey({ kitId: saved.kitId, choices: saved.choices }),
    );
    if (!priced || !priced.available) {
      // The server's change report names a kit it could not keep; do not say it twice
      if (!draft.changes.some((c) => c.type === "kit" && c.kitId === saved.kitId)) {
        notices.push({
          kind: "unavailable",
          message: `${priced?.name ?? "A kit"} is no longer available - it has been removed.`,
        });
      }
      continue;
    }
    const labels = priced.parts
      .filter((part) => saved.choices?.[part.partId] && part.variantName)
      .map((part) => `${part.name}: ${part.variantName}`);
    rebuiltKits.push({
      kitId: saved.kitId,
      slug: priced.slug ?? existing?.slug ?? "",
      name: priced.name ?? existing?.name ?? "Kit",
      image: priced.images[0] ?? existing?.image ?? "",
      price: priced.kitPrice,
      quantity: saved.quantity,
      ...(saved.choices && Object.keys(saved.choices).length > 0 ? { choices: saved.choices } : {}),
      ...(labels.length > 0 ? { choiceLabels: labels } : {}),
      ...(existing?.cartKitId ? { cartKitId: existing.cartKitId } : {}),
    });
  }
  let lines = rebuilt;
  let kits = rebuiltKits;
  if (signedIn) {
    const account = await matchAccountCart(
      rebuilt,
      rebuiltKits,
      new Set([
        // From the saved list: today's list leaves out what can no longer be bought at all
        ...draft.draftOrder.items.map((item) =>
          cartLineKey({ id: item.productId, variantId: item.variantId }),
        ),
        ...savedKits.map((kit) => cartKitKey({ kitId: kit.kitId, choices: kit.choices })),
      ]),
    );
    lines = account.lines;
    kits = account.kits;
    for (const name of account.removedOthers) {
      notices.push({
        kind: "cart",
        message: `${name} was not part of this saved checkout - it has been taken out of your cart.`,
      });
    }
    if (!account.complete) {
      logger.warn("Account cart does not match the restored checkout");
      notices.push({
        kind: "cart",
        message:
          "Your account cart could not be updated. Reload the page and check your cart before ordering.",
      });
    }
  }

  // Replace local cart contents. `clearCart` also drops a stale promo
  // validation, which the resume flow re-applies immediately afterwards.
  cart.clearCart();
  for (const line of lines) {
    useCartStore.getState().addItem(line, line.quantity);
  }
  useCartStore.getState().setCartKits(kits);

  return { notices };
}

/** Merge backend change-report entries with client-derived notices */
function collectNotices(draft: DraftResumeResponse, clientNotices: ResumeNotice[]): ResumeNotice[] {
  const notices = [...clientNotices];

  for (const change of draft.changes) {
    switch (change.type) {
      case "unavailable":
        notices.push({
          kind: "unavailable",
          message: "An item is no longer available and was removed.",
        });
        break;
      case "stock":
        notices.push({ kind: "stock", message: "An item is now out of stock and was removed." });
        break;
      case "kit":
        notices.push({
          kind: "unavailable",
          message: change.message ?? "A kit in your checkout is no longer available.",
        });
        break;
      case "promo":
        notices.push({
          kind: "promo",
          message: change.message ?? "Your promo code is no longer valid.",
        });
        break;
      case "shipping":
        notices.push({
          kind: "shipping",
          message: change.message ?? "Your shipping method is no longer available - pick another.",
        });
        break;
      case "price":
        notices.push({ kind: "price", message: change.message ?? "Product prices have changed." });
        break;
    }
  }

  // De-duplicate identical messages (backend report + client derived)
  const seen = new Set<string>();
  return notices.filter((notice) => {
    if (seen.has(notice.message)) return false;
    seen.add(notice.message);
    return true;
  });
}

function toOrderAddress(address: ShippingFormData | BillingFormData): OrderAddress {
  return {
    fullName: address.fullName,
    phoneNumber: normalizePhone(address.phone),
    addressLine1: address.address,
    addressLine2: "",
    city: address.city,
    state: address.province,
    postalCode: address.postalCode,
    country: "Pakistan",
  };
}

function addressToShippingForm(address: OrderAddress): Partial<ShippingFormData> {
  return {
    fullName: address.fullName,
    phone: address.phoneNumber,
    address: address.addressLine1,
    city: address.city,
    province: readableProvince(address.state),
    postalCode: address.postalCode ?? undefined,
  };
}

function addressToBillingForm(address: OrderAddress): BillingFormData {
  return {
    fullName: address.fullName,
    email: "",
    phone: address.phoneNumber,
    address: address.addressLine1,
    city: address.city,
    province: readableProvince(address.state),
    postalCode: address.postalCode ?? "",
  };
}

function addressesDiffer(shipping: OrderAddress, billing: OrderAddress | null): boolean {
  if (!billing) return false;
  return (
    shipping.fullName !== billing.fullName ||
    shipping.phoneNumber !== billing.phoneNumber ||
    shipping.addressLine1 !== billing.addressLine1 ||
    shipping.city !== billing.city ||
    shipping.state !== billing.state ||
    shipping.postalCode !== billing.postalCode
  );
}

const NO_ANSWER = "We could not reach the shop. Check your connection and try again.";
