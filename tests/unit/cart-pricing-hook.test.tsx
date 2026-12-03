/**
 * useCartPricing (frontend spec 054 FE 4b): the cart's prices come from the server's quote.
 * Pins the rules the owner decided on 2026-12-03 and the ones that protect the quote rate limit.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCartStore } from "@/store/useCartStore";
import { useCartPricing, resetRecentQuote, DEBOUNCE_MS, REUSE_MS } from "@/hooks/useCartPricing";
import type { BasketQuote } from "@/types/quote";
import type { ShippingMethod } from "@/types/api";

const mockQuoteBasket = vi.fn();
vi.mock("@/app/actions/quote", () => ({
  quoteBasket: (...args: unknown[]) => mockQuoteBasket(...args),
}));
vi.mock("@/hooks/useStoreSettings", () => ({
  useStoreSettings: () => ({ features: { giftWrap: false }, giftWrapFee: 200, loaded: true }),
}));

const SHIPPING = {
  id: "std",
  name: "Standard",
  baseCost: 250,
  conditionalCost: 250,
  freeShippingThreshold: null,
} as unknown as ShippingMethod;

const line = (quantity: number, over = {}) => ({
  id: "p1",
  slug: "p1",
  name: "Notebook",
  price: "Rs. 1,000",
  priceValue: 1000,
  image: "",
  category: "Paper",
  quantity,
  ...over,
});

const quoteFor = (over: Partial<BasketQuote> = {}, total = 2950): BasketQuote =>
  ({
    lines: [],
    unavailable: [],
    kits: [],
    totals: {
      subtotal: total - 250,
      discountAmount: 0,
      discountSource: null,
      shippingCost: 250,
      giftWrapTotal: 0,
      total,
    },
    itemSavings: { amount: 0, name: null },
    spend: { applied: null, hint: null },
    promo: { status: "none" },
    shipping: { methodId: "std", cost: 250 },
    ...over,
  }) as BasketQuote;

const ok = (quote: BasketQuote) => ({ success: true, data: { quote } });

const flush = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

const render = () => renderHook(() => useCartPricing({ shippingMethod: SHIPPING }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-03T10:00:00Z"));
  mockQuoteBasket.mockReset();
  resetRecentQuote();
  useCartStore.setState({ items: [line(2) as never], kits: [], promoCode: null, isHydrated: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useCartPricing", () => {
  it("waits for the cart to settle, then asks once", async () => {
    mockQuoteBasket.mockResolvedValue(ok(quoteFor()));
    const { result } = render();
    expect(result.current.status).toBe("loading");

    await flush(DEBOUNCE_MS - 1);
    expect(mockQuoteBasket).not.toHaveBeenCalled();

    // The shopper taps "+" again before the wait is over: still one call, for the final cart
    act(() => useCartStore.getState().updateQuantity("p1", 3, undefined));
    await flush(DEBOUNCE_MS - 1);
    expect(mockQuoteBasket).not.toHaveBeenCalled();

    await flush(2);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(mockQuoteBasket.mock.calls[0]![0].items).toEqual([{ productId: "p1", quantity: 3 }]);
    expect(mockQuoteBasket.mock.calls[0]![0].shippingMethodId).toBe("std");
    expect(result.current.status).toBe("ready");
    expect(result.current.view.total).toBe(2950);
    expect(result.current.view.fromQuote).toBe(true);
  });

  it("does not ask for an empty cart", async () => {
    useCartStore.setState({ items: [] });
    const { result } = render();
    await flush(DEBOUNCE_MS * 2);
    expect(mockQuoteBasket).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
  });

  it("ignores a slow answer to an old cart when a newer one has landed", async () => {
    let releaseOld!: (v: unknown) => void;
    mockQuoteBasket
      .mockImplementationOnce(() => new Promise((r) => (releaseOld = r)))
      .mockResolvedValueOnce(ok(quoteFor({}, 4250)));

    const { result } = render();
    await flush(DEBOUNCE_MS + 1); // old cart's request is now in flight
    act(() => useCartStore.getState().updateQuantity("p1", 4, undefined));
    await flush(DEBOUNCE_MS + 1);
    expect(result.current.view.total).toBe(4250);

    // The old answer arrives last and must not replace the newer one
    await act(async () => releaseOld(ok(quoteFor({}, 2950))));
    expect(result.current.view.total).toBe(4250);
    expect(result.current.status).toBe("ready");
  });

  it("shows regular prices and says so when the quote fails; Retry gets the real prices", async () => {
    mockQuoteBasket.mockResolvedValueOnce({ success: false, message: "down", data: undefined });
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);

    expect(result.current.status).toBe("error");
    expect(result.current.quote).toBeNull();
    expect(result.current.error).toMatch(/could not refresh prices/i);
    // Regular prices: 2 x 1,000 stored on the line, plus delivery by the method's rule
    expect(result.current.view).toMatchObject({
      subtotal: 2000,
      discount: 0,
      total: 2250,
      fromQuote: false,
    });

    mockQuoteBasket.mockResolvedValueOnce(ok(quoteFor()));
    act(() => result.current.retry());
    expect(result.current.status).toBe("loading");
    await flush(DEBOUNCE_MS + 1);
    expect(result.current.status).toBe("ready");
    expect(result.current.view.fromQuote).toBe(true);
  });

  it("tells the shopper how long to wait when the quote is rate limited", async () => {
    mockQuoteBasket.mockResolvedValueOnce({
      success: false,
      message: "slow down",
      error: { code: "RATE_LIMIT_EXCEEDED", details: { retryAfter: 120 } },
      data: undefined,
    });
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);
    expect(result.current.status).toBe("error");
    expect(result.current.error).toMatch(/try again/i);
  });

  it("answers a promo code at once, with no wait", async () => {
    mockQuoteBasket.mockResolvedValue(ok(quoteFor()));
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);
    mockQuoteBasket.mockClear();

    mockQuoteBasket.mockResolvedValueOnce(
      ok(
        quoteFor({
          promo: {
            status: "applied",
            code: "EID10",
            discountType: "PERCENTAGE",
            discountValue: 10,
            discountAmount: 200,
          },
          totals: {
            subtotal: 2700,
            discountAmount: 200,
            discountSource: "PROMO",
            shippingCost: 250,
            giftWrapTotal: 0,
            total: 2750,
          },
        }),
      ),
    );
    act(() => result.current.applyPromo(" eid10 "));
    expect(result.current.applying).toBe(true);
    await flush(0);

    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(mockQuoteBasket.mock.calls[0]![0].promoCode).toBe("EID10");
    expect(result.current.appliedCode).toBe("EID10");
    expect(result.current.applying).toBe(false);
    expect(result.current.view.discountLabel).toBe("Discount (EID10)");
  });

  it("drops a code the server refuses, keeps the reason, and does not ask with it again", async () => {
    mockQuoteBasket.mockResolvedValue(ok(quoteFor()));
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);
    mockQuoteBasket.mockClear();

    mockQuoteBasket.mockResolvedValueOnce(
      ok(quoteFor({ promo: { status: "invalid", message: "This promo code has expired" } })),
    );
    mockQuoteBasket.mockResolvedValue(ok(quoteFor()));
    act(() => result.current.applyPromo("OLD"));
    await flush(0);

    expect(result.current.promoMessage).toBe("This promo code has expired");
    expect(useCartStore.getState().promoCode).toBeNull();
    expect(result.current.appliedCode).toBeNull();

    // Dropping the code does not ask again for the basket the server has just priced without it
    expect(result.current.status).toBe("ready");
    await flush(DEBOUNCE_MS * 2);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(result.current.view.fromQuote).toBe(true);

    // The next cart change is quoted without the refused code (each wrong code costs one of 10 tries)
    act(() => useCartStore.getState().updateQuantity("p1", 5, undefined));
    await flush(DEBOUNCE_MS + 1);
    const last = mockQuoteBasket.mock.calls.at(-1)![0];
    expect(last.promoCode).toBeUndefined();
  });

  it("waits while told to (delivery methods still loading), then asks once with the method", async () => {
    mockQuoteBasket.mockResolvedValue(ok(quoteFor()));
    const { result, rerender } = renderHook(
      ({ ready }: { ready: boolean }) =>
        useCartPricing({ shippingMethod: ready ? SHIPPING : undefined, enabled: ready }),
      { initialProps: { ready: false } },
    );
    await flush(DEBOUNCE_MS * 2);
    expect(mockQuoteBasket).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");

    rerender({ ready: true });
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(mockQuoteBasket.mock.calls[0]![0].shippingMethodId).toBe("std");
  });

  it("keeps a code that spend and save beat, so the shopper can see why it is not used", async () => {
    mockQuoteBasket.mockResolvedValue(
      ok(
        quoteFor({
          promo: {
            status: "beaten",
            code: "EID10",
            wouldSave: 100,
            message: "Spend and save saves more.",
          },
        }),
      ),
    );
    useCartStore.setState({ promoCode: "EID10" });
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);

    expect(result.current.appliedCode).toBeNull();
    expect(result.current.promoCode).toBe("EID10");
    expect(result.current.quote?.promo.status).toBe("beaten");
  });

  it("reuses a fresh answer: cart then checkout ask the server once, until it gets old", async () => {
    mockQuoteBasket.mockResolvedValue(ok(quoteFor()));
    const first = render();
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    first.unmount();

    // Checkout mounts moments later with the same cart
    const second = render();
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(second.result.current.status).toBe("ready");
    second.unmount();

    // Much later the answer is old: ask again
    await flush(REUSE_MS + 1);
    render();
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(2);
  });

  it("refreshNow asks again whatever was just answered, and hands back the answer", async () => {
    mockQuoteBasket.mockResolvedValueOnce(ok(quoteFor({}, 2950)));
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);

    mockQuoteBasket.mockResolvedValueOnce(ok(quoteFor({}, 3150)));
    let fresh: BasketQuote | null = null;
    await act(async () => {
      fresh = await result.current.refreshNow();
    });
    expect(mockQuoteBasket).toHaveBeenCalledTimes(2);
    expect((fresh as BasketQuote | null)?.totals.total).toBe(3150);
    expect(result.current.view.total).toBe(3150);
  });

  it("matches a priced line to its cart line only while the quantity still agrees", async () => {
    const priced = {
      index: 0,
      productId: "p1",
      variantId: null,
      name: "Notebook",
      variantName: null,
      quantity: 2,
      regularUnitPrice: 1000,
      unitPrice: 900,
      lineTotal: 1800,
      dealType: "QUANTITY",
      dealName: "Buy 2 save 10%",
      dealEndsAt: null,
      savingsPerUnit: 100,
      nextTier: null,
      giftWrap: false,
      giftWrapFee: 0,
      inStock: true,
      availableQuantity: 50,
    };
    mockQuoteBasket.mockResolvedValue(ok(quoteFor({ lines: [priced as never] })));
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);

    const item = useCartStore.getState().items[0]!;
    expect(result.current.lineFor(item)?.unitPrice).toBe(900);
    // The shopper has just changed the quantity: the old price for 2 must not be shown against 3
    expect(result.current.lineFor({ ...item, quantity: 3 })).toBeUndefined();
  });

  it("flags a line whose product is gone, but not one that only needs a size chosen", async () => {
    const gone = {
      index: 0,
      productId: "p1",
      variantId: null,
      reason: "PRODUCT_UNAVAILABLE",
      message: "This product is no longer available",
    };
    mockQuoteBasket.mockResolvedValueOnce(ok(quoteFor({ unavailable: [gone as never] })));
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);
    expect(result.current.hasUnavailable).toBe(true);
    expect(result.current.unavailableFor(useCartStore.getState().items[0]!)?.message).toMatch(
      /no longer available/,
    );

    resetRecentQuote();
    mockQuoteBasket.mockResolvedValueOnce(
      ok(quoteFor({ unavailable: [{ ...gone, reason: "OPTION_REQUIRED" } as never] })),
    );
    act(() => useCartStore.getState().updateQuantity("p1", 7, undefined));
    await flush(DEBOUNCE_MS + 1);
    expect(result.current.hasUnavailable).toBe(false);
  });
});

describe("useCartPricing: kits (spec 054 FE 5b)", () => {
  const kitLine = (quantity: number, over = {}) => ({
    kitId: "k1",
    slug: "study-starter",
    name: "Study Starter Kit",
    image: "",
    price: 1500,
    quantity,
    choices: { "part-a": "v-red" },
    ...over,
  });
  const quotedKit = (over = {}) => ({
    index: 0,
    kitId: "k1",
    name: "Study Starter Kit",
    slug: "study-starter",
    quantity: 2,
    kitPrice: 1500,
    lineTotal: 3000,
    regularTotal: 3400,
    saving: 400,
    images: [],
    endsAt: null,
    available: true,
    issues: [],
    parts: [],
    ...over,
  });

  it("prices a cart that holds only a kit, and sends the kit with its choices", async () => {
    useCartStore.setState({ items: [], kits: [kitLine(2)] as never });
    mockQuoteBasket.mockResolvedValue(ok(quoteFor({ kits: [quotedKit()] as never }, 3250)));
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);

    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);
    expect(mockQuoteBasket.mock.calls[0]![0]).toMatchObject({
      items: [],
      kits: [{ kitId: "k1", quantity: 2, choices: { "part-a": "v-red" } }],
    });
    expect(result.current.status).toBe("ready");
    expect(result.current.view.total).toBe(3250);
  });

  it("gives each cart kit its priced line while the quantity still matches", async () => {
    useCartStore.setState({ items: [], kits: [kitLine(2)] as never });
    mockQuoteBasket.mockResolvedValue(ok(quoteFor({ kits: [quotedKit()] as never })));
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);

    const cartKit = useCartStore.getState().kits[0]!;
    expect(result.current.kitFor(cartKit)?.lineTotal).toBe(3000);
    // The shopper changed the quantity and the new quote has not landed: no stale price for it
    expect(result.current.kitFor({ ...cartKit, quantity: 3 })).toBeUndefined();
  });

  it("treats a kit with a problem as an unavailable line, so checkout is blocked", async () => {
    useCartStore.setState({ items: [], kits: [kitLine(2)] as never });
    mockQuoteBasket.mockResolvedValue(
      ok(
        quoteFor({
          kits: [
            quotedKit({
              available: false,
              lineTotal: 0,
              issues: [{ reason: "OUT_OF_STOCK", message: "Only 1 left" }],
            }),
          ] as never,
        }),
      ),
    );
    const { result } = render();
    await flush(DEBOUNCE_MS + 1);
    expect(result.current.hasUnavailable).toBe(true);
  });

  it("asks again when the kit's choices change", async () => {
    useCartStore.setState({ items: [], kits: [kitLine(1)] as never });
    mockQuoteBasket.mockResolvedValue(ok(quoteFor()));
    render();
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(1);

    act(() =>
      useCartStore.setState({ kits: [kitLine(1, { choices: { "part-a": "v-blue" } })] as never }),
    );
    await flush(DEBOUNCE_MS + 1);
    expect(mockQuoteBasket).toHaveBeenCalledTimes(2);
  });
});
