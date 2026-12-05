/**
 * Spec 061 §5: admin screens when a server action gets no answer. Each says so, stops its spinner, and does not take
 * a loaded list away.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PaymentVerificationPage from "@/app/admin/payment-verification/page";
import AdminProductsPage from "@/app/admin/products/page";
import AdminFeaturesPage from "@/app/admin/features/page";
import AdminCategoriesPage from "@/app/admin/categories/page";
import { ADMIN_NO_ANSWER, LOAD_NO_ANSWER, answered } from "@/lib/noAnswer";

const noAnswer = () => Promise.reject(new TypeError("Failed to fetch"));

const actions = vi.hoisted(() => ({
  getPendingVerifications: vi.fn(),
  getVerificationHistory: vi.fn(),
  verifyOrderPayment: vi.fn(),
  getProducts: vi.fn(),
  deleteProduct: vi.fn(),
  getLowStockProducts: vi.fn(),
  getAdminFeatures: vi.fn(),
  getCategoryTreeView: vi.fn(),
}));
vi.mock("@/app/actions/categories", () => ({ getCategoryTreeView: actions.getCategoryTreeView }));
vi.mock("@/app/actions/adminPayment", () => ({
  getPendingVerifications: actions.getPendingVerifications,
  getVerificationHistory: actions.getVerificationHistory,
  verifyOrderPayment: actions.verifyOrderPayment,
}));
vi.mock("@/app/actions/products", () => ({ getProducts: actions.getProducts }));
vi.mock("@/app/actions/admin", () => ({
  getLowStockProducts: actions.getLowStockProducts,
  deleteProduct: actions.deleteProduct,
}));
vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: { user: { role: "ADMIN" } }, status: "authenticated" }),
}));
vi.mock("@/app/actions/adminFeatures", () => ({
  getAdminFeatures: actions.getAdminFeatures,
  updateAdminFeature: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin",
}));

const waiting = {
  id: "o1",
  orderNumber: "ORD-LONG",
  displayNumber: "IBD-PV111",
  customer: { id: null, fullName: "Ayesha Khan", email: null, isGuest: true },
  total: 900,
  paymentAccountUsed: "bank",
  receiptUrl: null,
  receiptUploadedAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  items: [],
};
const pendingList = {
  success: true,
  data: { orders: [waiting], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } },
};
const comeBack = () => fireEvent(window, new Event("focus"));

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  actions.getPendingVerifications.mockResolvedValue(pendingList);
});

describe("the helper", () => {
  it("passes an answer through and turns none into a failure", async () => {
    await expect(answered(Promise.resolve({ success: true }))).resolves.toEqual({ success: true });
    await expect(answered(noAnswer())).resolves.toMatchObject({
      success: false,
      message: ADMIN_NO_ANSWER,
      error: { code: "NETWORK_ERROR" },
    });
  });
});

describe("payment verification", () => {
  it("keeps the list when a refresh gets no answer, and Retry loads it again", async () => {
    render(<PaymentVerificationPage />);
    await screen.findByText("IBD-PV111");

    actions.getPendingVerifications.mockImplementation(noAnswer);
    await act(async () => void comeBack());

    expect(screen.getByText(LOAD_NO_ANSWER)).toBeInTheDocument();
    expect(screen.getByText("Showing the last list that loaded.")).toBeInTheDocument();
    expect(screen.getByText("IBD-PV111")).toBeInTheDocument();

    actions.getPendingVerifications.mockResolvedValue(pendingList);
    await act(async () => screen.getByRole("button", { name: "Retry" }).click());

    expect(screen.queryByText(LOAD_NO_ANSWER)).not.toBeInTheDocument();
  });

  it("does not show one filter's list under another", async () => {
    render(<PaymentVerificationPage />);
    await screen.findByText("IBD-PV111");

    actions.getPendingVerifications.mockImplementation(noAnswer);
    await act(async () => {
      fireEvent.change(screen.getByRole("combobox"), { target: { value: "oldest" } });
    });

    expect(await screen.findByText(LOAD_NO_ANSWER)).toBeInTheDocument();
    expect(screen.queryByText("IBD-PV111")).not.toBeInTheDocument();
  });

  it("the history says it could not load instead of 'no verifications'", async () => {
    actions.getVerificationHistory.mockImplementation(noAnswer);
    render(<PaymentVerificationPage />);
    await screen.findByText("IBD-PV111");

    await act(async () => screen.getByRole("button", { name: /history/i }).click());

    expect(await screen.findByText(LOAD_NO_ANSWER)).toBeInTheDocument();
    expect(screen.queryByText("No verifications yet")).not.toBeInTheDocument();
  });
});

describe("other admin screens", () => {
  it("categories: says they could not be loaded, rather than that there are none", async () => {
    actions.getCategoryTreeView.mockImplementation(noAnswer);
    render(<AdminCategoriesPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(LOAD_NO_ANSWER);
    expect(screen.queryByText("No categories found")).not.toBeInTheDocument();

    actions.getCategoryTreeView.mockResolvedValue({ success: true, data: { categories: [] } });
    await act(async () => screen.getByRole("button", { name: "Try again" }).click());

    expect(await screen.findByText("No categories found")).toBeInTheDocument();
  });

  it("features: says it could not load", async () => {
    actions.getAdminFeatures.mockImplementation(noAnswer);
    render(<AdminFeaturesPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(LOAD_NO_ANSWER);
  });

  it("products: a delete with no answer keeps the product and says why", async () => {
    actions.getProducts.mockResolvedValue({
      success: true,
      data: {
        products: [
          {
            id: "p1",
            name: "Blue Register",
            slug: "r",
            price: 100,
            stockQuantity: 3,
            images: [],
            categories: [],
            isActive: true,
          },
        ],
      },
    });
    actions.deleteProduct.mockImplementation(noAnswer);
    const alert = vi.spyOn(window, "alert").mockImplementation(() => undefined);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<AdminProductsPage />);

    const buttons = await screen.findAllByRole("button", { name: /delete/i });
    await act(async () => buttons[0]!.click());

    await waitFor(() => expect(alert).toHaveBeenCalledWith(ADMIN_NO_ANSWER));
    expect(screen.getAllByText("Blue Register").length).toBeGreaterThan(0);
  });
});
