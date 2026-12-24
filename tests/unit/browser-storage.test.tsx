/**
 * Browsers where `localStorage` is missing, blocked or full (spec 072 §4.6). A missing one stopped the whole site for
 * a visitor on 2026-12-24 ("Cannot read properties of null (reading 'setItem')").
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckoutFormData } from "@/app/(protected)/checkout/types";

const placeOrder = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/orders", () => ({ placeOrder }));

const original = Object.getOwnPropertyDescriptor(window, "localStorage")!;
const setStorage = (get: () => unknown) =>
  Object.defineProperty(window, "localStorage", { configurable: true, get });
const refuse = (name: string) => () => {
  throw new DOMException(name, name);
};

const BROKEN = [
  ["missing", () => null],
  ["blocked", refuse("SecurityError")],
  ["full", () => ({ getItem: () => null, setItem: refuse("QuotaExceededError"), removeItem() {} })],
] as const;

const item = { id: "p1", name: "Pen", price: 50, quantity: 1, image: "", category: "Pens" };

beforeEach(() => vi.resetModules());
afterEach(() => {
  Object.defineProperty(window, "localStorage", original);
});

describe.each(BROKEN)("with %s storage", (_name, get) => {
  beforeEach(() => setStorage(get));

  it("the stores are ready and keep working until the page is reloaded", async () => {
    const { useUserStore } = await import("@/store/userStore");
    const { useCartStore } = await import("@/store/useCartStore");
    expect(useUserStore.getState().isHydrated).toBe(true);
    expect(useCartStore.getState().isHydrated).toBe(true);
    // The call that failed
    expect(() => useUserStore.getState().setHydrated()).not.toThrow();
    useCartStore.getState().addItem(item as never, 2);
    expect(useCartStore.getState().items).toMatchObject([{ id: "p1", quantity: 2 }]);
  });

  it("a placed order is reported as placed, not as failed", async () => {
    placeOrder.mockResolvedValue({ success: true, data: { id: "o1", orderNumber: "IBD-1" } });
    const { useCartStore } = await import("@/store/useCartStore");
    const { useOrderSubmission } =
      await import("@/app/(protected)/checkout/hooks/useOrderSubmission");
    useCartStore.getState().addItem(item as never, 1);
    const form = {
      shipping: { fullName: "A", phone: "03001234567", address: "Street 1", city: "Karachi" },
      payment: { method: "cod", account: null },
      promo: { code: null, applied: false },
      guest: { createAccount: false, password: "", honeypot: "" },
    } as unknown as CheckoutFormData;
    const { result } = renderHook(() => useOrderSubmission("token", "signature"));
    let answer: unknown;
    await act(async () => {
      answer = await result.current.submitOrder(form, { total: 50, promoCode: null });
    });
    expect(answer).toMatchObject({ success: true, orderNumber: "IBD-1" });
    expect(useCartStore.getState().items).toEqual([]);
  });
});

describe("with working storage", () => {
  it("the cart is still saved", async () => {
    const { useCartStore } = await import("@/store/useCartStore");
    useCartStore.getState().addItem(item as never, 1);
    // tests/setup.tsx replaces localStorage with mocks
    const [name, saved] = vi.mocked(window.localStorage.setItem).mock.lastCall!;
    expect(name).toBe("ibd-cart");
    expect(JSON.parse(saved).state.items).toMatchObject([{ id: "p1", quantity: 1 }]);
  });

  it("nothing is saved on the server, where one memory serves every visitor", async () => {
    const { getBrowserStorage } = await import("@/lib/browserStorage");
    vi.stubGlobal("window", undefined);
    expect(getBrowserStorage).toThrow();
    vi.unstubAllGlobals();
  });
});
