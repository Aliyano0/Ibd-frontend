import { describe, it, expect, beforeEach } from "vitest";
import { useCartStore } from "@/store/useCartStore";

describe("cart store: promo code (spec 054 FE 4b)", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], kits: [], promoCode: null });
  });

  it("keeps only the code, trimmed and upper case", () => {
    useCartStore.getState().setPromoCode("  eid10 ");
    expect(useCartStore.getState().promoCode).toBe("EID10");
    useCartStore.getState().setPromoCode("   ");
    expect(useCartStore.getState().promoCode).toBeNull();
  });

  it("is cleared with the cart", () => {
    useCartStore.getState().setPromoCode("EID10");
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().promoCode).toBeNull();
  });

  it("carries an applied code from the old saved cart and drops a refused one", () => {
    // The test setup stubs localStorage, so run the migration the way the persist layer does
    const migrate = useCartStore.persist.getOptions().migrate!;
    expect(useCartStore.persist.getOptions().version).toBe(2);

    const applied = migrate(
      { items: [], promoValidation: { valid: true, code: "EID10", discountAmount: 50 } },
      0,
    ) as Record<string, unknown>;
    expect(applied.promoCode).toBe("EID10");
    expect(applied).not.toHaveProperty("promoValidation");

    const refused = migrate(
      { items: [], promoValidation: { valid: false, message: "expired" } },
      0,
    ) as Record<string, unknown>;
    expect(refused.promoCode).toBeNull();

    const none = migrate({ items: [] }, 0) as Record<string, unknown>;
    expect(none.promoCode).toBeNull();
  });

  it("leaves an already migrated cart alone", () => {
    const migrate = useCartStore.persist.getOptions().migrate!;
    expect(migrate({ items: [], kits: [], promoCode: "EID10" }, 2)).toEqual({
      items: [],
      kits: [],
      promoCode: "EID10",
    });
  });
});
