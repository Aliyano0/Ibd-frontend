/** Spec 055 follow-up: "Reorder" on the account page reports in a dialog instead of a browser alert. */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { addToBothCarts } from "@/lib/accountCart";
import {
  REORDER_FAILED,
  ReorderResultDialog,
  reorderOutcome,
} from "@/app/(protected)/user/_tabs/ReorderResultDialog";

const mockAdd = vi.fn();
vi.mock("@/app/actions/cart", () => ({ addToCart: (...args: unknown[]) => mockAdd(...args) }));

const line = {
  id: "p1",
  variantId: "v1",
  slug: "glue",
  name: "Glue",
  price: "Rs. 100",
  priceValue: 100,
  image: "/x.png",
  category: "Glue",
};

describe("a reordered line", () => {
  it("goes into the account's cart, then the browser's with the account's id", async () => {
    mockAdd.mockResolvedValue({
      success: true,
      data: { items: [{ id: "cart-line-1", variantId: "v1", product: { id: "p1" } }] },
    });
    const add = vi.fn();
    await expect(addToBothCarts(line, 2, add)).resolves.toEqual({ added: true });
    expect(mockAdd).toHaveBeenCalledWith({ productId: "p1", variantId: "v1", quantity: 2 });
    expect(add).toHaveBeenCalledWith({ ...line, cartItemId: "cart-line-1" }, 2);
  });

  it("is not put in the browser's cart when the account refuses it", async () => {
    mockAdd.mockResolvedValue({ success: false, message: "Only 1 in stock" });
    const add = vi.fn();
    await expect(addToBothCarts(line, 2, add)).resolves.toEqual({
      added: false,
      reason: "Only 1 in stock",
    });
    expect(add).not.toHaveBeenCalled();
  });
});

describe("what a reorder says", () => {
  it("everything added", () => {
    expect(reorderOutcome(1, [], [])).toEqual({
      title: "Added to your cart",
      message: "1 item added to your cart.",
    });
  });

  it("some added, some needing an option or unavailable", () => {
    const { title, message } = reorderOutcome(2, ["Tape"], ["Glue", "Pen"]);
    expect(title).toBe("Some items were added");
    expect(message.split("\n\n")).toEqual([
      "2 items added to your cart.",
      "Choose a size or colour on the product page for: Tape",
      "2 items unavailable: Glue, Pen",
    ]);
  });

  it("names what the account's cart refused, with the reason", () => {
    expect(reorderOutcome(0, [], [], ["Glue (Only 1 in stock)"])).toEqual({
      title: "Nothing was added to your cart",
      message: "Could not be added: Glue (Only 1 in stock)",
    });
    expect(reorderOutcome(1, [], [], ["Pen (please try again)"]).title).toBe(
      "Some items were added",
    );
  });

  it("nothing added", () => {
    expect(reorderOutcome(0, [], ["Glue"])).toEqual({
      title: "Nothing was added to your cart",
      message: "1 item unavailable: Glue",
    });
    expect(reorderOutcome(0, [], []).message).toMatch(/currently unavailable/);
  });
});

describe("the reorder dialog", () => {
  it("is absent until there is something to say", () => {
    render(<ReorderResultDialog outcome={null} onClose={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("has one button, which closes it", async () => {
    const onClose = vi.fn();
    render(<ReorderResultDialog outcome={REORDER_FAILED} onClose={onClose} />);
    expect(screen.getByRole("dialog")).toHaveTextContent("Reorder failed");
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
