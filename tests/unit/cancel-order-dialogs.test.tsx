/**
 * Spec 055, fault B9: "Cancel Order" on the account page only pretended to cancel. It must ask first, cancel on
 * the server and report what the server said, without the browser's own confirm and alert boxes.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  CancelOrderDialogs,
  CUSTOMER_CANCEL_REASON,
} from "@/app/(protected)/user/_tabs/CancelOrderDialogs";
import type { Order } from "@/types/api";

const mockCancel = vi.fn();
vi.mock("@/app/actions/orders", () => ({
  cancelOrder: (...args: unknown[]) => mockCancel(...args),
}));

const order = { id: "order-1", orderNumber: "IBD-1001" } as unknown as Order;
const onClose = vi.fn();
const onSettled = vi.fn();
const show = () =>
  render(<CancelOrderDialogs order={order} onClose={onClose} onSettled={onSettled} />);
const confirmCancel = () => userEvent.click(screen.getByRole("button", { name: "Cancel order" }));

beforeEach(() => {
  mockCancel.mockReset().mockResolvedValue({ success: true });
  onClose.mockReset();
  onSettled.mockReset();
});

describe("cancelling an order from the account page", () => {
  it("shows nothing until an order is chosen", () => {
    render(<CancelOrderDialogs order={null} onClose={onClose} onSettled={onSettled} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks first, and keeping the order calls nothing", async () => {
    show();
    expect(screen.getByRole("dialog")).toHaveTextContent("Cancel this order?");
    await userEvent.click(screen.getByRole("button", { name: "Keep order" }));
    expect(mockCancel).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("cancels on the server with a reason, then says it worked", async () => {
    show();
    await confirmCancel();
    expect(mockCancel).toHaveBeenCalledWith("order-1", CUSTOMER_CANCEL_REASON);
    expect(await screen.findByText(/has been cancelled successfully/)).toBeInTheDocument();
    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Keep order" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows the server's reason when it refuses, and does not claim success", async () => {
    mockCancel.mockResolvedValue({
      success: false,
      message: "Please contact support to cancel shipped or processing orders",
    });
    show();
    await confirmCancel();
    expect(await screen.findByText("Order not cancelled")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("Please contact support");
    expect(screen.queryByText(/successfully/)).not.toBeInTheDocument();
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("reports a failure when the request itself breaks", async () => {
    mockCancel.mockRejectedValue(new Error("network down"));
    show();
    await confirmCancel();
    expect(await screen.findByText("Order not cancelled")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("Please try again");
  });

  it("cannot be sent twice or dismissed while the request is running", async () => {
    let finish: (value: { success: boolean }) => void = () => {};
    mockCancel.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    show();
    await confirmCancel();
    const working = screen.getByRole("button", { name: /working/i });
    expect(working).toBeDisabled();
    expect(screen.getByRole("button", { name: "Keep order" })).toBeDisabled();
    await userEvent.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    finish({ success: true });
    expect(await screen.findByText(/has been cancelled successfully/)).toBeInTheDocument();
    expect(mockCancel).toHaveBeenCalledTimes(1);
  });
});
