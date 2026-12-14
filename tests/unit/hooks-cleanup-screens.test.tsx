/**
 * More behaviour pinned for the React Hooks rewrites of the lint cleanup (spec 055 phase 4).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useSession } from "next-auth/react";
import SearchModal from "@/components/header/SearchModal";
import { ReceiptViewerModal } from "@/app/admin/payment-verification/ReceiptViewerModal";
import HeroSection from "@/components/HeroSection";
import QuickViewModal from "@/components/product/QuickViewModal";
import { ShippingStep } from "@/app/(protected)/checkout/components/ShippingStep";
import { AuthSync } from "@/components/AuthSync";
import CartPage from "@/app/(protected)/cart/page";
import AdminCategoriesPage from "@/app/admin/categories/page";
import AdminPromoCodesPage from "@/app/admin/promo-codes/page";
import AdminShippingMethodsPage from "@/app/admin/shipping-methods/page";
import { VariantManagement } from "@/components/admin/VariantManagement";
import { useShippingMethods } from "@/app/(protected)/checkout/hooks/useShippingMethods";
import { useCartStore } from "@/store/useCartStore";
import { getProducts } from "@/app/actions/products";
import { getUserAddresses, getUserProfile, getWishlist } from "@/app/actions/user";
import { getCart } from "@/app/actions/cart";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { getCategoryTreeView } from "@/app/actions/categories";
import { getAllPromoCodes } from "@/app/actions/adminPromo";
import { getAllShippingMethodsAdmin } from "@/app/actions/adminShipping";
import { getProductVariants } from "@/app/actions/variants";
import { createMockProduct } from "@/tests/utils";
import type { ComponentProps } from "react";

const ok = <T,>(data: T) => ({ success: true as const, message: "ok", data });
const reducedMotion = vi.hoisted(() => ({ value: false }));

vi.mock("motion/react", async (original) => ({
  ...(await original<typeof import("motion/react")>()),
  useReducedMotion: () => reducedMotion.value,
}));
vi.mock("@/app/actions/products", () => ({
  getProducts: vi.fn(),
  checkStock: vi.fn(async () => ({ success: false, message: "no" })),
}));
vi.mock("@/app/actions/user", () => ({
  getUserAddresses: vi.fn(),
  addAddress: vi.fn(),
  getUserProfile: vi.fn(),
  getWishlist: vi.fn(),
  mergeWishlist: vi.fn(),
}));
vi.mock("@/app/actions/auth", () => ({ checkEmailAvailability: vi.fn(), logoutUser: vi.fn() }));
vi.mock("@/app/actions/cart", () => ({
  getCart: vi.fn(),
  addToCart: vi.fn(),
  addKitToCart: vi.fn(),
  updateCartKit: vi.fn(),
  updateCartItem: vi.fn(),
  removeFromCart: vi.fn(),
  removeCartKit: vi.fn(),
}));
vi.mock("@/app/actions/shippingMethods", () => ({ getShippingMethods: vi.fn() }));
vi.mock("@/app/actions/categories", () => ({
  getCategoryTreeView: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
  reorderCategories: vi.fn(),
}));
vi.mock("@/app/actions/adminPromo", () => ({
  getAllPromoCodes: vi.fn(),
  createPromoCode: vi.fn(),
  updatePromoCode: vi.fn(),
  deletePromoCode: vi.fn(),
  getPromoCodeStats: vi.fn(),
}));
vi.mock("@/app/actions/adminShipping", () => ({
  getAllShippingMethodsAdmin: vi.fn(),
  createShippingMethod: vi.fn(),
  updateShippingMethod: vi.fn(),
  deleteShippingMethod: vi.fn(),
}));
vi.mock("@/app/actions/variants", () => ({
  getProductVariants: vi.fn(),
  createVariant: vi.fn(),
  updateVariant: vi.fn(),
  deleteVariant: vi.fn(),
  setDefaultVariant: vi.fn(),
}));
vi.mock("@/app/actions/variant-images", () => ({
  getVariantImages: vi.fn(),
  uploadVariantImages: vi.fn(),
  deleteVariantImage: vi.fn(),
}));

const method = (id: string, name: string) => ({
  id,
  name,
  baseCost: 200,
  freeShippingThreshold: null,
  conditionalCost: null,
  isActive: true,
  displayOrder: 0,
});

beforeEach(() => {
  vi.clearAllMocks();
  reducedMotion.value = false;
  vi.mocked(useSession).mockReturnValue({ data: null, status: "unauthenticated" } as ReturnType<
    typeof useSession
  >);
  vi.mocked(getShippingMethods).mockResolvedValue(
    ok({
      shippingMethods: [method("m1", "Standard post"), method("m2", "Express rider")],
    }) as never,
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("header search", () => {
  it("drops the old results when the text becomes too short", async () => {
    vi.mocked(getProducts).mockResolvedValue(
      ok({
        products: [
          createMockProduct({
            name: "Blue Tape",
            categories: [{ category: { name: "Tapes", slug: "tapes" } }],
          }),
        ],
      }) as never,
    );
    render(<SearchModal onClose={vi.fn()} categories={[]} />);
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "tape" } });
    await screen.findByText("Blue Tape");

    fireEvent.change(box, { target: { value: "t" } });
    // The panel leaves with a short animation
    await waitFor(() => expect(screen.queryByText("Blue Tape")).toBeNull());
    fireEvent.change(box, { target: { value: "ta" } });
    expect(screen.queryByText("Blue Tape")).toBeNull();
  });
});

describe("receipt viewer", () => {
  const props: ComponentProps<typeof ReceiptViewerModal> = {
    order: {
      id: "o1",
      orderNumber: "IBD-1",
      total: 100,
      items: [],
      customer: { id: "u1", fullName: "A", email: "a@example.com", isGuest: false },
      paymentAccountUsed: "bank",
      receiptUrl: null,
      receiptUploadedAt: null,
      createdAt: new Date().toISOString(),
    },
    busy: false,
    onClose: vi.fn(),
    onApprove: vi.fn(),
    onReject: vi.fn(),
  };
  const pointer = (fine: boolean) =>
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: fine, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );

  it("offers keyboard shortcuts with a mouse, not on touch", () => {
    pointer(true);
    const mouse = render(<ReceiptViewerModal {...props} />);
    expect(screen.getByText(/shortcuts/i)).toBeTruthy();
    mouse.unmount();

    pointer(false);
    render(<ReceiptViewerModal {...props} />);
    expect(screen.queryByText(/shortcuts/i)).toBeNull();
  });
});

describe("home hero", () => {
  it("renders the autoplay controls on the server and removes pause for reduced motion after mount", () => {
    reducedMotion.value = true;
    expect(renderToString(<HeroSection />)).toContain("Pause slideshow");
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    render(<HeroSection />);
    expect(screen.queryByLabelText("Pause slideshow")).toBeNull();
  });
});

describe("quick view", () => {
  it("renders nothing on the server and the dialog in the browser", async () => {
    vi.mocked(getProductVariants).mockResolvedValue(ok({ variants: [] }) as never);
    const product = createMockProduct() as ComponentProps<typeof QuickViewModal>["product"];
    const modal = <QuickViewModal product={product} isOpen onClose={vi.fn()} />;
    expect(renderToString(modal)).toBe("");
    render(modal);
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });
});

describe("checkout saved addresses", () => {
  it("fills the form from the default address", async () => {
    vi.mocked(getUserAddresses).mockResolvedValue(
      ok([
        {
          id: "a1",
          fullName: "Saved Person",
          phoneNumber: "03001234567",
          addressLine1: "1 Saved Street",
          city: "Karachi",
          state: "Sindh",
          postalCode: "75000",
          isDefault: true,
        },
      ]) as never,
    );
    const onChange = vi.fn();
    const data = {
      fullName: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      postalCode: "",
      province: "Sindh",
      saveAddress: false,
    } as ComponentProps<typeof ShippingStep>["data"];
    render(
      <ShippingStep
        data={data}
        errors={{}}
        isAuthenticated
        regionalDelivery={false}
        guestCreateAccount={false}
        honeypot=""
        setHoneypot={vi.fn()}
        onChange={onChange}
        onNext={vi.fn()}
        useSeparateBilling={false}
        setUseSeparateBilling={vi.fn()}
        billingData={null}
        billingErrors={{}}
        onBillingChange={vi.fn()}
      />,
    );
    await waitFor(() => expect(onChange).toHaveBeenCalledWith("address", "1 Saved Street"));
    expect(onChange).toHaveBeenCalledWith("fullName", "Saved Person");
    expect(getUserAddresses).toHaveBeenCalledTimes(1);
  });
});

describe("account sync", () => {
  it("loads the profile once for a signed-in person, even when the session object changes", async () => {
    vi.mocked(getUserProfile).mockResolvedValue({ success: false, message: "no" } as never);
    vi.mocked(getWishlist).mockResolvedValue(ok({ items: [] }) as never);
    vi.mocked(getCart).mockResolvedValue({ success: false, message: "no" } as never);
    const signedIn = () =>
      ({
        data: { user: { id: "u1", email: "a@example.com", name: "A", role: "USER" } },
        status: "authenticated",
      }) as ReturnType<typeof useSession>;
    vi.mocked(useSession).mockReturnValue(signedIn());
    const view = render(<AuthSync />);
    await waitFor(() => expect(getWishlist).toHaveBeenCalledTimes(1));
    vi.mocked(useSession).mockReturnValue(signedIn());
    await act(async () => view.rerender(<AuthSync />));
    expect(getUserProfile).toHaveBeenCalledTimes(1);
    expect(getCart).toHaveBeenCalledTimes(2);
  });
});

describe("delivery method defaults", () => {
  it("checkout picks the first method", async () => {
    const hook = renderHook(() => useShippingMethods());
    await waitFor(() => expect(hook.result.current.selectedId).toBe("m1"));
    expect(getShippingMethods).toHaveBeenCalledTimes(1);
  });

  it("cart picks the first method and keeps the shopper's later choice", async () => {
    useCartStore.setState({
      isHydrated: true,
      items: [
        {
          id: "p1",
          slug: "pen",
          name: "Pen",
          price: "Rs. 100",
          priceValue: 100,
          image: "/placeholder-product.svg",
          category: "Pens",
          quantity: 1,
        },
      ],
      kits: [],
    });
    render(<CartPage />);
    const option = (name: string) => screen.getByText(name).closest("label") as HTMLElement;
    await screen.findByText("Standard post");
    expect(option("Standard post").className).toContain("border-ibd-navy");
    fireEvent.click(screen.getByText("Express rider"));
    expect(option("Express rider").className).toContain("border-ibd-navy");
    expect(option("Standard post").className).not.toContain("border-ibd-navy ");
    expect(getShippingMethods).toHaveBeenCalledTimes(1);
  });
});

describe("admin lists load once when the screen opens", () => {
  it("categories", async () => {
    vi.mocked(getCategoryTreeView).mockResolvedValue(ok({ categories: [] }) as never);
    render(<AdminCategoriesPage />);
    await screen.findByRole("heading", { level: 1 });
    await act(async () => {});
    expect(getCategoryTreeView).toHaveBeenCalledTimes(1);
  });

  it("promo codes", async () => {
    vi.mocked(getAllPromoCodes).mockResolvedValue(ok({ promoCodes: [] }) as never);
    render(<AdminPromoCodesPage />);
    await screen.findByRole("heading", { level: 1 });
    await act(async () => {});
    expect(getAllPromoCodes).toHaveBeenCalledTimes(1);
  });

  it("shipping methods", async () => {
    vi.mocked(getAllShippingMethodsAdmin).mockResolvedValue(ok({ shippingMethods: [] }) as never);
    render(<AdminShippingMethodsPage />);
    await screen.findByRole("heading", { level: 1 });
    await act(async () => {});
    expect(getAllShippingMethodsAdmin).toHaveBeenCalledTimes(1);
  });

  it("variants, and again only for another product", async () => {
    vi.mocked(getProductVariants).mockClear();
    vi.mocked(getProductVariants).mockResolvedValue(ok({ variants: [] }) as never);
    const view = render(<VariantManagement productId="p1" />);
    await act(async () => {});
    await act(async () => view.rerender(<VariantManagement productId="p1" />));
    expect(getProductVariants).toHaveBeenCalledTimes(1);
    await act(async () => view.rerender(<VariantManagement productId="p2" />));
    expect(getProductVariants).toHaveBeenCalledTimes(2);
  });
});
