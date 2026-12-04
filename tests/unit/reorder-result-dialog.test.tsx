/** Spec 055 follow-up: "Reorder" on the account page reports in a dialog instead of a browser alert. */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  REORDER_FAILED,
  ReorderResultDialog,
  reorderOutcome,
} from "@/app/(protected)/user/_tabs/ReorderResultDialog";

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
