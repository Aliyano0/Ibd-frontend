/**
 * The manual-order item picker (frontend spec 054 FE 6, found in the browser run): adding a product waits for its
 * options to load. A quantity typed on another line meanwhile used to be overwritten when the load finished (the add
 * built its list from the lines as they were when the product was clicked), so an order could go out with 1 instead
 * of 3. The add must build on the lines as they are when the load finishes.
 */
import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ItemPicker from "@/app/admin/orders/new/ItemPicker";
import type { ManualDraftItem } from "@/lib/manualOrder";

const product = (id: string, name: string) => ({
  id,
  name,
  slug: name.toLowerCase().replace(/ /g, "-"),
  sku: `SKU-${id}`,
  price: 100,
  stockQuantity: 50,
  isActive: true,
  hasVariants: false,
  giftWrapAvailable: true,
});

const pending: Array<() => void> = [];
vi.mock("@/app/actions/manualOrders", () => ({
  searchStaffCatalogue: vi.fn(async (query: string) => ({
    success: true,
    data: {
      products: [query.startsWith("Note") ? product("p1", "Notebook") : product("p2", "Tray")],
      pagination: {},
    },
  })),
}));
vi.mock("@/app/actions/variants", () => ({
  // The second product's options are slow: they resolve only when the test says so.
  getProductVariants: vi.fn(
    (id: string) =>
      new Promise((resolve) => {
        const done = () => resolve({ success: true, data: { variants: [] } });
        if (id === "p2") pending.push(done);
        else done();
      }),
  ),
}));

function Harness() {
  const [items, setItems] = useState<ManualDraftItem[]>([]);
  return (
    <ItemPicker
      items={items}
      onChange={setItems}
      isAdmin={true}
      giftWrapEnabled={false}
      giftWrapFee={0}
      errors={{}}
      quoteLines={{}}
      hasKits={false}
    />
  );
}

describe("manual-order item picker: adding while another line is edited", () => {
  it("keeps the quantity typed on a line while a second product is still loading", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByLabelText("Search products"), "Notebook");
    await user.click(await screen.findByRole("button", { name: /Notebook/ }));
    const qty = await screen.findByLabelText("Quantity for Notebook");
    expect(qty).toHaveValue(1);

    // Start adding the second product; its options are still loading ...
    await user.clear(screen.getByLabelText("Search products"));
    await user.type(screen.getByLabelText("Search products"), "Tray");
    await user.click(await screen.findByRole("button", { name: /Tray/ }));

    // ... and staff set the first line to 3 meanwhile
    fireEvent.change(qty, { target: { value: "3" } });
    expect(qty).toHaveValue(3);

    // The second product's options arrive
    pending.splice(0).forEach((done) => done());
    await waitFor(() => expect(screen.getByLabelText("Quantity for Tray")).toBeInTheDocument());

    expect(screen.getByLabelText("Quantity for Notebook")).toHaveValue(3);
    expect(screen.getByLabelText("Quantity for Tray")).toHaveValue(1);
  });
});
