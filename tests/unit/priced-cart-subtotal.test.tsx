/**
 * usePricedCartSubtotal (frontend spec 054 FE 4b follow-up): the header and the checkout gate show the server's price
 * for the goods, without a server call on every page view.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCartStore } from "@/store/useCartStore";
import { usePricedSubtotal } from "@/store/usePricedSubtotal";
import { usePricedCartSubtotal } from "@/hooks/usePricedCartSubtotal";
import { useCartPricing, resetRecentQuote, DEBOUNCE_MS } from "@/hooks/useCartPricing";
import type { BasketQuote } from "@/types/quote";

const mockQuoteBasket = vi.fn();
let mockPathname = "/";
vi.mock("@/app/actions/quote", () => ({
  quoteBasket: (...args: unknown[]) => mockQuoteBasket(...args),
}));
vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  usePathname: () => mockPathname,
}));
vi.mock("@/hooks/useStoreSettings", () => ({
  useStoreSettings: () => ({ features: { giftWrap: false }, giftWrapFee: 200, loaded: true }),
}));

const line = (quantity: number) => ({
  id: "p1",
  slug: "p1",
  name: "Notebook",
  price: "Rs. 1,000",
  priceValue: 1000, // the stored price, above what the server charges
  image: "",
  category: "Paper",
  quantity,
});

const quoteWithSubtotal = (subtotal: number) =>
  ({
    success: true,
    data: {
      quote: {
        lines: [],
        unavailable: [],
        kits: [],
        totals: {
          subtotal,
          discountAmount: 0,
          discountSource: null,
          shippingCost: 0,
          giftWrapTotal: 0,
          total: subtotal,
        },
        itemSavings: { amount: 0, name: null },
        spend: { applied: null, hint: null },
        promo: { status: "none" },
        shipping: null,
      } as BasketQuote,
    },
  }) as const;

const flush = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-03T10:00:00Z"));
  mockQuoteBasket.mockReset();
  mockPathname = "/";
  resetRecentQuote();
  usePricedSubtotal.getState().clear();
  useCartStore.setState({ items: [line(3) as never], promoCode: null, isHydrated: true });
});
afterEach(() => vi.useRealTimers());

describe("usePricedCartSubtotal", () => {
  it("shows the stored-price total at first, then the server's price", async () => {
    mockQuoteBasket.mockResolvedValue(quoteWithSubtotal(2700));
    const { result } = renderHook(() => usePricedCartSubtotal());
    expect(result.current).toBe(3000);

    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    // The lines only: no delivery method, no code, no gift wrap
    expect(mockQuoteBasket.mock.calls[0]![0]).toEqual({
      items: [{ productId: "p1", quantity: 3 }],
    });
    expect(result.current).toBe(2700);
  });

  it("asks once for a burst of cart changes, and again only when the lines change", async () => {
    mockQuoteBasket.mockResolvedValueOnce(quoteWithSubtotal(2700));
    const { result } = renderHook(() => usePricedCartSubtotal());
    act(() => useCartStore.getState().updateQuantity("p1", 4, undefined));
    act(() => useCartStore.getState().updateQuantity("p1", 5, undefined));
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(mockQuoteBasket.mock.calls[0]![0].items[0].quantity).toBe(5);

    mockQuoteBasket.mockResolvedValueOnce(quoteWithSubtotal(3600));
    act(() => useCartStore.getState().updateQuantity("p1", 6, undefined));
    // While the new figure is on the way the old one is not shown for the new cart
    expect(result.current).toBe(6000);
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(2);
    expect(result.current).toBe(3600);
  });

  it("does not ask again when moving between pages: the known price is reused", async () => {
    mockQuoteBasket.mockResolvedValue(quoteWithSubtotal(2700));
    const first = renderHook(() => usePricedCartSubtotal());
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    first.unmount();

    // Another component (the checkout gate) mounts with the same cart
    const second = renderHook(() => usePricedCartSubtotal());
    await flush(DEBOUNCE_MS * 3);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(second.result.current).toBe(2700);
  });

  it("does not ask when the caller does not show the number (the header on a phone)", async () => {
    const { result } = renderHook(() => usePricedCartSubtotal({ enabled: false }));
    await flush(DEBOUNCE_MS * 2);
    expect(mockQuoteBasket).not.toHaveBeenCalled();
    expect(result.current).toBe(3000);
  });

  it("does not ask for an empty cart", async () => {
    useCartStore.setState({ items: [] });
    renderHook(() => usePricedCartSubtotal());
    await flush(DEBOUNCE_MS * 2);
    expect(mockQuoteBasket).not.toHaveBeenCalled();
  });

  it("does not ask before the cart has loaded from storage", async () => {
    useCartStore.setState({ isHydrated: false });
    renderHook(() => usePricedCartSubtotal());
    await flush(DEBOUNCE_MS * 2);
    expect(mockQuoteBasket).not.toHaveBeenCalled();
  });

  it.each(["/cart", "/checkout", "/checkout/"])(
    "does not ask on %s: that page quotes by itself",
    async (path) => {
      mockPathname = path;
      renderHook(() => usePricedCartSubtotal());
      await flush(DEBOUNCE_MS * 2);
      expect(mockQuoteBasket).not.toHaveBeenCalled();
    },
  );

  it("still asks on a page whose address only starts with the same letters", async () => {
    mockPathname = "/cartoons";
    mockQuoteBasket.mockResolvedValue(quoteWithSubtotal(2700));
    renderHook(() => usePricedCartSubtotal());
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
  });

  it("keeps the stored-price figure when the call fails, without an error", async () => {
    mockQuoteBasket.mockResolvedValue({ success: false, message: "down", data: undefined });
    const { result } = renderHook(() => usePricedCartSubtotal());
    await flush(DEBOUNCE_MS + 1);
    expect(result.current).toBe(3000);

    mockQuoteBasket.mockRejectedValueOnce(new Error("network"));
    act(() => useCartStore.getState().updateQuantity("p1", 2, undefined));
    await flush(DEBOUNCE_MS + 1);
    expect(result.current).toBe(2000);
  });

  it("takes the price from the cart page's own quote, with no call of its own", async () => {
    // The cart page is open: it quotes and fills the shared price
    mockPathname = "/cart";
    mockQuoteBasket.mockResolvedValue(quoteWithSubtotal(2700));
    renderHook(() => useCartPricing({ shippingMethod: undefined }));
    const header = renderHook(() => usePricedCartSubtotal());
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(header.result.current).toBe(2700);

    // The shopper leaves the cart: the header already knows the price, so no new call
    mockPathname = "/products";
    header.rerender();
    await flush(DEBOUNCE_MS * 3);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(header.result.current).toBe(2700);
  });
});
