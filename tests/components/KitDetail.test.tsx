/**
 * The kit page and "add to cart" (frontend spec 054 FE 5b): a kit cannot be added until every option the shopper
 * chooses is chosen; a guest's kit goes to the browser cart, a signed-in shopper's to the account first (the
 * account's answer is the truth); limits and refusals reach the shopper.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import KitDetailClient from "@/components/kits/KitDetailClient";
import { useCartStore } from "@/store/useCartStore";
import type { PublicKit } from "@/types/kits";

let signedIn = false;
vi.mock("next-auth/react", () => ({
  useSession: () => ({
    data: signedIn ? { user: { id: "u1" } } : null,
    status: signedIn ? "authenticated" : "unauthenticated",
  }),
}));

const addKitToCart = vi.fn();
vi.mock("@/app/actions/cart", () => ({
  addKitToCart: (...a: unknown[]) => addKitToCart(...a),
}));
const toastError = vi.fn();
const toastSuccess = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    error: (...a: unknown[]) => toastError(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
  },
}));

const kit = (over: Partial<PublicKit> = {}): PublicKit => ({
  id: "k1",
  name: "Study Starter Kit",
  slug: "study-starter",
  description: "Everything for term one.",
  images: ["https://res.cloudinary.com/x/k.jpg"],
  price: 1500,
  endsAt: null,
  campaignSlug: null,
  available: true,
  availableQuantity: 3,
  saving: 200,
  singleUnitTotal: 1700,
  parts: [
    {
      id: "part-a",
      productId: "p1",
      productName: "Notebook",
      productSlug: "notebook",
      image: null,
      quantity: 2,
      shopperChoosesOption: true,
      variantId: null,
      variantName: null,
      options: [
        { id: "v-red", name: "Red", attributes: { color: "Red" }, inStock: true },
        { id: "v-blue", name: "Blue", attributes: { color: "Blue" }, inStock: false },
      ],
    },
    {
      id: "part-b",
      productId: "p2",
      productName: "Pen",
      productSlug: "pen",
      image: null,
      quantity: 1,
      shopperChoosesOption: false,
      variantId: "v-black",
      variantName: "Black",
      options: [],
    },
  ],
  ...over,
});

beforeEach(() => {
  signedIn = false;
  addKitToCart.mockReset();
  toastError.mockClear();
  toastSuccess.mockClear();
  useCartStore.setState({ items: [], kits: [], promoCode: null });
});

describe("kit page", () => {
  it("shows the set price, the true saving, what is in the kit and the fixed option", () => {
    render(<KitDetailClient kit={kit()} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Study Starter Kit" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Rs. 1,500")).toBeInTheDocument();
    expect(screen.getByText("You save Rs. 200")).toBeInTheDocument();
    expect(screen.getByText(/2 in each kit/)).toBeInTheDocument();
    expect(screen.getByText(/Black/)).toBeInTheDocument();
  });

  it("says nothing about a saving when there is none", () => {
    render(<KitDetailClient kit={kit({ saving: null })} />);
    expect(screen.queryByText(/You save/)).not.toBeInTheDocument();
  });

  it("will not add until the shopper has chosen, and says which product needs a choice", async () => {
    render(<KitDetailClient kit={kit()} />);
    const add = screen.getByRole("button", { name: "Choose options" });
    expect(add).toBeDisabled();
    expect(screen.getByText(/Choose Notebook above/)).toBeInTheDocument();
    // A sold-out option cannot be picked
    expect(screen.getByRole("radio", { name: /color: Blue/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: /color: Red/ }));
    expect(screen.getByRole("button", { name: "Add to Cart" })).toBeEnabled();
  });

  it("puts a guest's kit in the browser cart with its choices and as many as were asked", async () => {
    render(<KitDetailClient kit={kit()} />);
    await userEvent.click(screen.getByRole("radio", { name: /color: Red/ }));
    await userEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    await userEvent.click(screen.getByRole("button", { name: "Add to Cart" }));

    const [line] = useCartStore.getState().kits;
    expect(line).toMatchObject({
      kitId: "k1",
      quantity: 2,
      price: 1500,
      choices: { "part-a": "v-red" },
    });
    expect(addKitToCart).not.toHaveBeenCalled();
    expect(await screen.findByRole("link", { name: "View cart" })).toHaveAttribute("href", "/cart");
  });

  it("does not let the quantity go past the stock", async () => {
    render(<KitDetailClient kit={kit({ availableQuantity: 2 })} />);
    const plus = screen.getByRole("button", { name: "Increase quantity" });
    await userEvent.click(plus);
    expect(plus).toBeDisabled();
    expect(screen.getByText(/Only 2 kits in stock/)).toBeInTheDocument();
  });

  it("sends a signed-in shopper's kit to the account and takes the account's line, with its id", async () => {
    signedIn = true;
    addKitToCart.mockResolvedValue({
      success: true,
      data: {
        kits: [
          {
            id: "ck1",
            kitId: "k1",
            name: "Study Starter Kit",
            slug: "study-starter",
            quantity: 1,
            kitPrice: 1500,
            lineTotal: 1500,
            regularTotal: 1700,
            saving: 200,
            images: [],
            endsAt: null,
            available: true,
            issues: [],
            parts: [],
            choices: { "part-a": "v-red" },
            index: 0,
          },
        ],
      },
    });
    render(<KitDetailClient kit={kit()} />);
    await userEvent.click(screen.getByRole("radio", { name: /color: Red/ }));
    await userEvent.click(screen.getByRole("button", { name: "Add to Cart" }));

    await waitFor(() => expect(useCartStore.getState().kits).toHaveLength(1));
    expect(addKitToCart).toHaveBeenCalledWith({
      kitId: "k1",
      quantity: 1,
      choices: { "part-a": "v-red" },
    });
    expect(useCartStore.getState().kits[0]?.cartKitId).toBe("ck1");
  });

  it("shows the account's refusal and adds nothing", async () => {
    signedIn = true;
    addKitToCart.mockResolvedValue({ success: false, message: "Only 1 kit left in stock" });
    render(<KitDetailClient kit={kit()} />);
    await userEvent.click(screen.getByRole("radio", { name: /color: Red/ }));
    await userEvent.click(screen.getByRole("button", { name: "Add to Cart" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Only 1 kit left in stock"));
    expect(useCartStore.getState().kits).toHaveLength(0);
  });

  it("stops at the stock counting what is already in the cart", async () => {
    useCartStore.setState({
      kits: [
        {
          kitId: "k1",
          slug: "study-starter",
          name: "Study Starter Kit",
          image: "",
          price: 1500,
          quantity: 3,
          choices: { "part-a": "v-red" },
        },
      ],
    });
    render(<KitDetailClient kit={kit({ availableQuantity: 3 })} />);
    await userEvent.click(screen.getByRole("radio", { name: /color: Red/ }));
    await userEvent.click(screen.getByRole("button", { name: "Add to Cart" }));

    expect(toastError).toHaveBeenCalledWith(expect.stringMatching(/already have all 3/));
    expect(useCartStore.getState().kits[0]?.quantity).toBe(3);
  });

  it("offers nothing to buy for a kit that is out of stock or whose offer has ended", () => {
    const { unmount } = render(<KitDetailClient kit={kit({ available: false })} />);
    expect(screen.getByText(/out of stock right now/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add to cart/i })).not.toBeInTheDocument();
    unmount();

    render(<KitDetailClient kit={kit({ endsAt: "2020-01-01T00:00:00.000Z" })} />);
    return waitFor(() => expect(screen.getByText(/offer has ended/i)).toBeInTheDocument());
  });
});
