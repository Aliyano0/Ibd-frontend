/** Spec 074 §3 and §5: the order panel's block in every state, and the quick link form. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Order, ReviewLinkState } from "@/types/api";

const actions = vi.hoisted(() => ({
  getOrderReviewLink: vi.fn(),
  createOrderReviewLink: vi.fn(),
  createQuickReviewLink: vi.fn(),
  getReviewLinks: vi.fn(),
  cancelReviewLink: vi.fn(),
}));
vi.mock("@/app/actions/reviewLinks", () => actions);
vi.mock("@/app/actions/manualOrders", () => ({
  searchStaffCatalogue: vi.fn(async () => ({
    success: true,
    data: {
      products: [
        { id: "p1", name: "Gel Pen", sku: "GP", price: 50, stockQuantity: 0, isActive: true },
        { id: "p2", name: "Gel Old", sku: "GO", price: 50, stockQuantity: 5, isActive: false },
      ],
    },
  })),
}));

import OrderReviewLink from "@/components/admin/OrderReviewLink";
import ReviewLinksPanel from "@/components/admin/ReviewLinksPanel";

const order = (extra: object = {}) =>
  ({
    id: "o1",
    status: "DELIVERED",
    paymentStatus: "PAID",
    shippingAddress: { fullName: "Sara Khan", phoneNumber: "0300 1234567" },
    ...extra,
  }) as unknown as Order;
const state = (name: ReviewLinkState, extra: object = {}) => ({
  success: true,
  data: {
    id: "i1",
    state: name,
    channel: "STAFF",
    createdAt: "2026-12-25T10:00:00.000Z",
    expiresAt: "2027-01-24T10:00:00.000Z",
    createdBy: "Sara",
    reviewed: 1,
    total: 3,
    ...extra,
  },
});
const made = {
  success: true,
  data: {
    url: "https://shop.test/review/tok",
    expiresAt: "2027-01-24T10:00:00.000Z",
    customerName: "Sara Khan",
    products: ["Pen"],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  actions.createOrderReviewLink.mockResolvedValue(made);
  actions.createQuickReviewLink.mockResolvedValue(made);
  actions.cancelReviewLink.mockResolvedValue({ success: true, data: null });
  actions.getReviewLinks.mockResolvedValue({
    success: true,
    data: { links: [], pagination: { totalPages: 1 } },
  });
});

describe("OrderReviewLink", () => {
  it.each([
    ["NONE", /Ask the customer for a review/, "Create review link"],
    ["EMAIL_WAITING", /A review email is planned/, "Create review link"],
    [
      "ACTIVE",
      /Made by Sara on 25 December, works until 24 January · 1 of 3 reviewed/,
      "Make a new link",
    ],
    ["EXPIRED", /stopped working on 24 January/, "Make a new link"],
    ["CANCELLED", /was cancelled/, "Make a new link"],
    ["DONE", /Every item is reviewed/, null],
  ] as const)("%s", async (name, text, button) => {
    actions.getOrderReviewLink.mockResolvedValue(state(name));
    render(<OrderReviewLink order={order()} />);
    expect(await screen.findByText(text)).toBeInTheDocument();
    if (button) expect(screen.getByRole("button", { name: button })).toBeEnabled();
    else expect(screen.queryByRole("button")).toBeNull();
    expect(!!screen.queryByRole("button", { name: "Cancel link" })).toBe(name === "ACTIVE");
  });

  it("makes a link, then offers WhatsApp as a real link with the message, and takes the focus", async () => {
    actions.getOrderReviewLink.mockResolvedValue(state("NONE"));
    render(<OrderReviewLink order={order()} />);
    await userEvent.click(await screen.findByRole("button", { name: "Create review link" }));
    const whatsApp = await screen.findByRole("link", { name: "Open WhatsApp" });
    const url = new URL(whatsApp.getAttribute("href")!);
    expect(url.host + url.pathname).toBe("wa.me/923001234567");
    expect(url.searchParams.get("text")).toContain("https://shop.test/review/tok");
    expect(document.activeElement).toHaveTextContent("The review link is ready for Sara Khan.");
  });

  it("offers only Copy without a phone number", async () => {
    actions.getOrderReviewLink.mockResolvedValue(state("NONE"));
    render(<OrderReviewLink order={order({ shippingAddress: { fullName: "Sara" } })} />);
    await userEvent.click(await screen.findByRole("button", { name: "Create review link" }));
    expect(await screen.findByRole("button", { name: "Copy link" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open WhatsApp" })).toBeNull();
  });

  it("asks before replacing or cancelling a link that works", async () => {
    actions.getOrderReviewLink.mockResolvedValue(state("ACTIVE"));
    render(<OrderReviewLink order={order()} />);
    await userEvent.click(await screen.findByRole("button", { name: "Make a new link" }));
    expect(screen.getByText(/already has stops working/)).toBeInTheDocument();
    expect(actions.createOrderReviewLink).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByRole("button", { name: "Cancel link" }));
    expect(actions.cancelReviewLink).not.toHaveBeenCalled();
    await userEvent.click(screen.getAllByRole("button", { name: "Cancel link" }).at(-1)!);
    await waitFor(() => expect(actions.cancelReviewLink).toHaveBeenCalledWith("i1"));
  });

  it("asks nothing for a refunded order", () => {
    render(<OrderReviewLink order={order({ paymentStatus: "REFUNDED" })} />);
    expect(screen.getByText(/was refunded/)).toBeInTheDocument();
    expect(actions.getOrderReviewLink).not.toHaveBeenCalled();
  });

  it("offers another try when the state cannot be read, also when there is no answer", async () => {
    actions.getOrderReviewLink.mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    render(<OrderReviewLink order={order()} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the review link.");
    actions.getOrderReviewLink.mockResolvedValue(state("NONE"));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Create review link" })).toBeInTheDocument();
  });
});

describe("quick link form", () => {
  const addPen = async () => {
    await userEvent.type(screen.getByLabelText("Search products"), "Gel");
    await userEvent.click(await screen.findByRole("button", { name: /Gel Pen/ }));
  };

  it("sends the name and products, uses the phone only for WhatsApp, and empties the form", async () => {
    render(<ReviewLinksPanel />);
    await userEvent.type(screen.getByLabelText("Customer's name"), " Hina ");
    await userEvent.type(screen.getByLabelText(/WhatsApp number/), "0300 7654321");
    await addPen();
    await userEvent.click(screen.getByRole("button", { name: "Create review link" }));
    const whatsApp = await screen.findByRole("link", { name: "Open WhatsApp" });
    expect(whatsApp.getAttribute("href")).toContain("wa.me/923007654321");
    expect(actions.createQuickReviewLink).toHaveBeenCalledWith({
      customerName: "Hina",
      productIds: ["p1"],
    });
    expect(screen.getByLabelText("Customer's name")).toHaveValue("");
    expect(actions.getReviewLinks).toHaveBeenCalledTimes(2);
  });

  it("says what is missing before asking the server", async () => {
    render(<ReviewLinksPanel />);
    const send = () => userEvent.click(screen.getByRole("button", { name: "Create review link" }));
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("customer's name");
    await userEvent.type(screen.getByLabelText("Customer's name"), "Hina");
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("at least one product");
    await userEvent.type(screen.getByLabelText(/WhatsApp number/), "0300 12");
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("not complete");
    expect(actions.createQuickReviewLink).not.toHaveBeenCalled();
  });

  it("does not offer a hidden product or the same one twice, and lets one be removed", async () => {
    render(<ReviewLinksPanel />);
    await addPen();
    await userEvent.type(screen.getByLabelText("Search products"), "Gel");
    expect(await screen.findByRole("button", { name: /Gel Old.*Not on sale/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Gel Pen.*Added/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Remove Gel Pen" }));
    expect(screen.getByRole("button", { name: /Gel Pen.*Add$/ })).toBeEnabled();
  });

  it("lists links with their order, and cancels only one that works", async () => {
    const item = (id: string, name: ReviewLinkState, extra: object = {}) => ({
      ...state(name).data,
      id,
      customerName: `Customer ${id}`,
      products: ["Gel Pen"],
      order: null,
      ...extra,
    });
    actions.getReviewLinks.mockResolvedValue({
      success: true,
      data: {
        links: [
          item("a", "ACTIVE", { order: { id: "o9", displayNumber: "IBD-AB123" } }),
          item("b", "EXPIRED"),
        ],
        pagination: { totalPages: 1 },
      },
    });
    render(<ReviewLinksPanel />);
    const [first, second] = await screen.findAllByRole("listitem");
    expect(within(first!).getByRole("link", { name: "Order IBD-AB123" })).toHaveAttribute(
      "href",
      "/admin/orders?order=o9",
    );
    expect(within(second!).queryByRole("button")).toBeNull();
    await userEvent.click(within(first!).getByRole("button", { name: "Cancel link" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Cancel link" }).at(-1)!);
    await waitFor(() => expect(actions.cancelReviewLink).toHaveBeenCalledWith("a"));
  });
});
