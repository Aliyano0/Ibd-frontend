/**
 * Spec 058 F6: the badge buttons shared by the create and edit product forms.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { BadgePicker, PRODUCT_BADGES } from "@/components/admin/product-form/BadgePicker";
import { toggleBadge } from "@/lib/adminProductForm";

const Harness = ({ start = [] as string[] }) => {
  const [selected, setSelected] = useState(start);
  return (
    <BadgePicker selected={selected} onToggle={(b) => setSelected((s) => toggleBadge(s, b))} />
  );
};

describe("BadgePicker", () => {
  it("offers Sale, Hot, New and Limited, none picked, with no counter", () => {
    render(<Harness />);
    expect(PRODUCT_BADGES.map((b) => b.value)).toEqual(["SALE", "HOT", "NEW", "LIMITED"]);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Sale",
      "Hot",
      "New",
      "Limited",
    ]);
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });

  it("sends the badge's value when a button is pressed", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<BadgePicker selected={[]} onToggle={onToggle} />);
    await user.click(screen.getByRole("button", { name: "Limited" }));
    expect(onToggle).toHaveBeenCalledWith("LIMITED");
  });

  it("counts one badge, then two with the maximum noted, and disables the other buttons at two", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Hot" }));
    expect(screen.getByText("1 badge selected")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New" }));
    expect(screen.getByText("2 badges selected (maximum reached)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sale" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Limited" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hot" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "New" })).toBeEnabled();
  });

  it("frees the buttons again when one badge is dropped", async () => {
    const user = userEvent.setup();
    render(<Harness start={["HOT", "NEW"]} />);
    await user.click(screen.getByRole("button", { name: "Hot" }));
    expect(screen.getByText("1 badge selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sale" })).toBeEnabled();
  });

  it("colours a picked badge and leaves the others outlined", () => {
    render(<BadgePicker selected={["SALE"]} onToggle={() => {}} />);
    expect(screen.getByRole("button", { name: "Sale" }).className).toContain("bg-red-500");
    expect(screen.getByRole("button", { name: "Hot" }).className).toContain("border-gray-200");
  });
});
