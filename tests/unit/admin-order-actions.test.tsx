/**
 * Spec 055 §25: an action on the admin order list that fails to reach the server must say so, not throw. An unhandled
 * rejection there was reported to Sentry as a TypeError on /admin/orders.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminOrdersPage from "@/app/admin/orders/page";

const admin = vi.hoisted(() => ({
  getAllOrders: vi.fn(),
  updateOrderStatus: vi.fn(),
  updateOrderPaymentStatus: vi.fn(),
  setOrderItemWrapped: vi.fn(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("@/app/actions/admin", () => admin);
vi.mock("@/app/actions/orders", () => ({ getOrderById: vi.fn() }));
vi.mock("@/app/actions/adminPayment", () => ({ verifyOrderPayment: vi.fn() }));
vi.mock("@/components/admin/CourierPanel", () => ({
  default: () => null,
  CourierFields: () => null,
}));
vi.mock("sonner", () => ({ toast }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));

const order = {
  id: "order-1",
  orderNumber: "ORD-LONG-1",
  displayNumber: "IBD-AB123",
  status: "CONFIRMED",
  paymentMethod: "COD",
  paymentStatus: "PENDING",
  subtotal: "500",
  shippingCost: "200",
  total: "700",
  createdAt: "2026-12-01T10:00:00.000Z",
  shippingAddress: { fullName: "Ayesha Khan", addressLine1: "House 1", city: "Karachi" },
  items: [
    { id: "item-1", productName: "Notebook", quantity: 1, unitPrice: "500", totalPrice: "500" },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  admin.getAllOrders.mockResolvedValue({ success: true, data: { orders: [order] } });
});

const openOrder = async () => {
  render(<AdminOrdersPage />);
  fireEvent.click(await screen.findByRole("button", { name: "View Details" }));
};

describe("actions on the admin order list when the request fails", () => {
  it("marking the payment collected says so and leaves the order as it was", async () => {
    admin.updateOrderPaymentStatus.mockRejectedValue(new TypeError("Failed to fetch"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await openOrder();

    fireEvent.click(await screen.findByRole("button", { name: "Mark Payment Collected" }));
    fireEvent.click(await screen.findByRole("button", { name: "Mark Collected" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Could not update the payment status"),
      ),
    );
    expect(toast.success).not.toHaveBeenCalled();
    // The question stays open, and the order is not shown as collected
    expect(screen.getByRole("button", { name: "Mark Collected" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Payment Collected" })).not.toBeInTheDocument();
  });

  it("copying the order ID without a clipboard says so", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    await openOrder();

    fireEvent.click(await screen.findByRole("button", { name: "Copy ID" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not copy the order ID"));
  });
});

describe("a refresh of the admin order list that fails", () => {
  const comeBack = () => fireEvent(window, new Event("focus"));

  it.each([
    ["no answer", () => admin.getAllOrders.mockRejectedValue(new TypeError("Failed to fetch"))],
    ["a refusal", () => admin.getAllOrders.mockResolvedValue({ success: false, message: "Busy" })],
  ])("keeps the list on screen and says so (%s)", async (_name, fail) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<AdminOrdersPage />);
    await screen.findByText("IBD-AB123");

    fail();
    comeBack();

    expect(await screen.findByText("Could not refresh the orders")).toBeInTheDocument();
    expect(screen.getByText(/showing the list as it was at/i)).toBeInTheDocument();
    expect(screen.getByText("IBD-AB123")).toBeInTheDocument();

    // The next good answer clears the warning
    admin.getAllOrders.mockResolvedValue({ success: true, data: { orders: [order] } });
    comeBack();
    await waitFor(() =>
      expect(screen.queryByText("Could not refresh the orders")).not.toBeInTheDocument(),
    );
  });

  it("with nothing loaded yet, does not claim there are no orders", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    admin.getAllOrders.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<AdminOrdersPage />);

    expect(await screen.findByText("The orders could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("No orders found.")).not.toBeInTheDocument();
  });
});
