/**
 * The customer's expanded order (account → Orders → View Details) names the order by the short number the customer
 * reads, types and finds in the email ("IBD-HE280"), as the list above it does, and Copy copies that number.
 * The long internal ID showed here before; it is now only the answer for an order that has no short number.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { createMockProduct } from "@/tests/utils";

vi.mock("@/app/actions/orders", () => ({ getOrders: vi.fn(), cancelOrder: vi.fn() }));
vi.mock("@/app/actions/payment", () => ({ getReceiptThumbnail: vi.fn(async () => null) }));
vi.mock("@/app/actions/products", () => ({ getProductById: vi.fn() }));
vi.mock("@/app/actions/cart", () => ({ addToCart: vi.fn() }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { OrderDetailsTab } from "@/app/(protected)/user/_tabs/AccountShell";

type Order = ComponentProps<typeof OrderDetailsTab>["order"];
const order = (over: Record<string, unknown> = {}) =>
  ({
    id: "cmxcfr3dy000enjzpyaz1ug84",
    orderNumber: "cmxcfr3dy000fnjzp5longreference",
    displayNumber: "IBD-HE280",
    status: "CONFIRMED",
    paymentMethod: "COD",
    paymentStatus: "PENDING",
    subtotal: "500",
    shippingCost: "200",
    total: "700",
    createdAt: "2026-12-01T10:00:00.000Z",
    shippingAddress: {
      fullName: "Ayesha Khan",
      addressLine1: "House 1",
      city: "Karachi",
      state: "Sindh",
      postalCode: "74000",
      country: "Pakistan",
      phoneNumber: "+923001234567",
    },
    items: [
      {
        id: "item-1",
        productId: "p1",
        productName: "Notebook",
        quantity: 1,
        unitPrice: "500",
        price: "500",
        totalPrice: "500",
        product: createMockProduct({ id: "p1" }),
      },
    ],
    ...over,
  }) as unknown as Order;

const draw = (o: Order) =>
  render(<OrderDetailsTab order={o} onCancel={vi.fn()} onReordered={vi.fn()} />);

let writeText: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.clearAllMocks();
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});
afterEach(() =>
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }),
);

describe("the order ID card", () => {
  it("shows the short number, not the internal ID", () => {
    draw(order());
    expect(screen.getByText("IBD-HE280")).toBeInTheDocument();
    expect(screen.queryByText("cmxcfr3dy000enjzpyaz1ug84")).not.toBeInTheDocument();
  });

  it("Copy ID copies the short number", async () => {
    draw(order());
    fireEvent.click(screen.getByRole("button", { name: /copy id/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("IBD-HE280"));
    expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
  });

  it("an order with no short number falls back to its long reference, then to the internal ID", () => {
    const first = draw(order({ displayNumber: null }));
    expect(screen.getByText("cmxcfr3dy000fnjzp5longreference")).toBeInTheDocument();
    first.unmount();
    draw(order({ displayNumber: undefined, orderNumber: undefined }));
    expect(screen.getByText("cmxcfr3dy000enjzpyaz1ug84")).toBeInTheDocument();
  });

  it("says so when the copy does not work", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    draw(order());
    fireEvent.click(screen.getByRole("button", { name: /copy id/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not copy the order ID"));
  });
});
