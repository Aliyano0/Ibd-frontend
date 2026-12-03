/**
 * Frontend spec 054 FE 4c — how an order says what its deals did. The server stored every amount; the screens only
 * group kit parts, name the deal behind a line, and lay out the stored summary rows.
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { groupOrderLines, lineDealNote, orderSummaryRows } from "@/lib/orderPricing";
import {
  OrderKitBlock,
  OrderLineDealNote,
  OrderSummaryRowsView,
} from "@/components/order/OrderPricingParts";

const pen = {
  id: "l1",
  productName: "Gel Pen",
  quantity: 3,
  unitPrice: "300.00",
  totalPrice: "900.00",
  regularUnitPrice: "350.00",
  dealType: "QUANTITY",
  dealName: "Pen bulk price",
};
const kitPart = (id: string, name: string, quantity: number, total: string) => ({
  id,
  productName: name,
  quantity,
  unitPrice: "1.00",
  totalPrice: total,
  dealType: "KIT",
  kitName: "Back to School Kit",
  kitGroupId: "g1",
  kitQuantity: 2,
});

describe("lineDealNote", () => {
  it("names the deal and the whole-line saving", () => {
    expect(lineDealNote(pen)).toEqual({
      name: "Pen bulk price",
      regularUnitPrice: 350,
      unitPrice: 300,
      saved: 150,
    });
  });

  it("is null with no deal, no saving, a hand price, a kit part or an old order", () => {
    expect(lineDealNote({ ...pen, dealType: null, dealName: null })).toBeNull();
    expect(lineDealNote({ ...pen, regularUnitPrice: "300.00" })).toBeNull();
    expect(lineDealNote({ ...pen, regularUnitPrice: null })).toBeNull();
    expect(lineDealNote({ ...pen, dealType: "MANUAL" })).toBeNull();
    expect(lineDealNote({ ...pen, kitGroupId: "g1" })).toBeNull();
  });

  it("falls back to a plain name when the deal has none", () => {
    expect(lineDealNote({ ...pen, dealName: null })?.name).toBe("Quantity price");
    expect(lineDealNote({ ...pen, dealType: "SALE", dealName: " " })?.name).toBe("Sale price");
  });
});

describe("groupOrderLines", () => {
  it("puts a kit's parts in one block at the first part's place, other lines untouched", () => {
    const entries = groupOrderLines([
      pen,
      kitPart("k1", "Notebook", 4, "300.00"),
      { ...pen, id: "l2" },
      kitPart("k2", "Ruler", 2, "199.99"),
    ]);
    expect(entries.map((e) => e.kind)).toEqual(["line", "kit", "line"]);
    const kit = entries[1];
    if (kit.kind !== "kit") throw new Error("expected a kit");
    expect(kit.name).toBe("Back to School Kit");
    expect(kit.quantity).toBe(2);
    // the parts' totals are the truth, added to the paisa
    expect(kit.total).toBe(499.99);
    expect(kit.parts.map((p) => p.perKit)).toEqual([2, 1]);
  });

  it("keeps a part with no group id as a normal line", () => {
    expect(groupOrderLines([{ ...pen, kitName: "X", kitGroupId: null }])[0].kind).toBe("line");
  });
});

describe("orderSummaryRows", () => {
  const order = {
    subtotal: "900.00",
    giftWrapTotal: "0.00",
    shippingCost: "250.00",
    tax: "0.00",
    discountAmount: "100.00",
    autoDiscountAmount: "150.00",
    spendDealName: "Spend 800 save 100",
    total: "1050.00",
  };

  it("lays out the stored amounts and adds up to the total without subtracting the automatic saving again", () => {
    const rows = orderSummaryRows(order);
    expect(rows.subtotal + rows.giftWrap + rows.shipping + rows.tax - rows.discount).toBe(
      rows.total,
    );
    expect(rows.autoSaved).toBe(150);
    expect(rows.discountLabel).toBe("Spend and save: Spend 800 save 100");
  });

  it("calls any other discount just 'Discount'", () => {
    expect(orderSummaryRows({ ...order, spendDealName: null }).discountLabel).toBe("Discount");
  });

  it("uses the lines when an old answer has no subtotal", () => {
    expect(orderSummaryRows({ total: 900 }, [pen]).subtotal).toBe(900);
  });
});

describe("order parts on screen", () => {
  it("shows the deal note under a line", () => {
    render(<OrderLineDealNote item={pen} />);
    expect(screen.getByText(/Pen bulk price/)).toBeTruthy();
    expect(screen.getByText(/saved Rs\. 150/)).toBeTruthy();
  });

  it("shows nothing for a line with no deal", () => {
    const { container } = render(<OrderLineDealNote item={{ ...pen, dealType: null }} />);
    expect(container.textContent).toBe("");
  });

  it("shows a kit once, with its parts per kit and one price", () => {
    const kit = groupOrderLines([
      kitPart("k1", "Notebook", 4, "300.00"),
      kitPart("k2", "Ruler", 2, "199.99"),
    ])[0];
    if (kit.kind !== "kit") throw new Error("expected a kit");
    render(<OrderKitBlock group={kit} audience="customer" />);
    expect(screen.getByText(/2 × Back to School Kit/)).toBeTruthy();
    expect(screen.getByText("Rs. 499.99", { exact: false })).toBeTruthy();
    expect(screen.getByText(/Notebook/).textContent).toContain("× 2");
    expect(screen.getByText(/Ruler/).textContent).toContain("× 1");
  });

  it("shows the summary: goods, saving note, delivery, spend and save row, total", () => {
    const rows = orderSummaryRows({
      subtotal: 900,
      shippingCost: 250,
      discountAmount: 100,
      autoDiscountAmount: 150,
      spendDealName: "Spend 800 save 100",
      total: 1050,
    });
    render(<OrderSummaryRowsView rows={rows} skin="account" />);
    expect(screen.getByTestId("order-auto-saved").textContent).toMatch(/Includes Rs\. 150 off/);
    expect(screen.getByTestId("order-discount-row").textContent).toMatch(
      /Spend and save: Spend 800 save 100.*100/,
    );
    expect(screen.queryByText("FREE")).toBeNull();
  });

  it("hides the saving note, discount and tax when there are none, and says FREE delivery", () => {
    const rows = orderSummaryRows({ subtotal: 500, shippingCost: 0, total: 500 });
    render(<OrderSummaryRowsView rows={rows} skin="tracking" />);
    expect(screen.queryByTestId("order-auto-saved")).toBeNull();
    expect(screen.queryByTestId("order-discount-row")).toBeNull();
    expect(screen.queryByText("Tax")).toBeNull();
    expect(screen.getByText("FREE")).toBeTruthy();
  });
});
