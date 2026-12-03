/**
 * Behaviour of the screens whose React Hooks code was rewritten in the lint cleanup (spec 055 phase 4).
 * Written against the code before the rewrite, so the rewrite cannot change what a person sees.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import AdminLayout from "@/app/admin/layout";
import VariantWizardModal from "@/components/admin/VariantWizardModal";
import { ReceiptReUploadModal } from "@/app/(protected)/user/ReceiptReUploadModal";
import VerifyEmailPage from "@/app/(protected)/verify-email/page";

vi.mock("@/app/actions/auth", () => ({ logoutUser: vi.fn() }));
vi.mock("@/app/actions/auth-nextauth", () => ({
  verifyEmail: vi.fn(),
  resendVerificationEmail: vi.fn(),
}));
vi.mock("@/app/actions/admin", () => ({
  getDashboardOverview: vi.fn(async () => ({
    success: true,
    message: "ok",
    data: { attention: { reviewsPending: 3 } },
  })),
  createProductVariant: vi.fn(),
  setDefaultVariant: vi.fn(),
}));
vi.mock("@/app/actions/payment", () => ({ reUploadOrderReceipt: vi.fn() }));
vi.mock("@/app/actions/csrf", () => ({ getCSRFTokenPair: vi.fn() }));
vi.mock("@/app/(protected)/checkout/components/ReceiptUpload", () => ({
  ReceiptUpload: ({ onUploadSuccess }: { onUploadSuccess: (t: string, f: string) => void }) => (
    <button onClick={() => onUploadSuccess("token", "image/png")}>fake upload</button>
  ),
}));

beforeEach(() => {
  vi.mocked(useSession).mockReturnValue({
    data: { user: { role: "ADMIN" } },
    status: "authenticated",
  } as ReturnType<typeof useSession>);
  const router: Partial<ReturnType<typeof useRouter>> = {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
  };
  vi.mocked(useRouter).mockReturnValue(router as ReturnType<typeof useRouter>);
});

describe("admin shell", () => {
  it("marks the current page, shows the waiting reviews and closes the drawer when the page changes", async () => {
    vi.mocked(usePathname).mockReturnValue("/admin/dashboard");
    const view = render(<AdminLayout>content</AdminLayout>);
    const toggle = view.container.querySelector("button[aria-expanded]") as HTMLButtonElement;

    expect(screen.getByRole("link", { name: /dashboard/i, current: "page" })).toBeTruthy();
    await waitFor(() => expect(screen.getByLabelText("3 reviews waiting")).toBeTruthy());

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    vi.mocked(usePathname).mockReturnValue("/admin/orders");
    view.rerender(<AdminLayout>content</AdminLayout>);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(
      screen.getAllByRole("link", { name: /orders/i, current: "page" }).length,
    ).toBeGreaterThan(0);
  });
});

describe("variant wizard", () => {
  const props = {
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    productId: "p1",
    productName: "Pen",
    productSku: "PEN",
    basePrice: 10,
  };

  it("starts from nothing each time it is opened", () => {
    const view = render(<VariantWizardModal {...props} isOpen />);
    const name = () => screen.getByPlaceholderText(/attribute name/i) as HTMLInputElement;
    fireEvent.change(name(), { target: { value: "Weight" } });
    expect(name().value).toBe("Weight");

    view.rerender(<VariantWizardModal {...props} isOpen={false} />);
    view.rerender(<VariantWizardModal {...props} isOpen />);
    expect(name().value).toBe("");
  });
});

describe("receipt re-upload", () => {
  it("forgets the uploaded file when it is opened again", () => {
    const props = { orderId: "o1", onClose: vi.fn(), onSuccess: vi.fn() };
    const view = render(<ReceiptReUploadModal {...props} open />);
    const submit = () => screen.getByRole("button", { name: /submit/i }) as HTMLButtonElement;
    expect(submit().disabled).toBe(true);
    fireEvent.click(screen.getByText("fake upload"));
    expect(submit().disabled).toBe(false);

    act(() => view.rerender(<ReceiptReUploadModal {...props} open={false} />));
    act(() => view.rerender(<ReceiptReUploadModal {...props} open />));
    expect(screen.getAllByRole("button", { name: /submit/i }).at(-1)).toHaveProperty(
      "disabled",
      true,
    );
  });
});

describe("email verification", () => {
  it("says it failed at once when the link carries no token", () => {
    vi.mocked(useSearchParams).mockReturnValue(
      new URLSearchParams() as ReturnType<typeof useSearchParams>,
    );
    render(<VerifyEmailPage />);
    expect(screen.getByRole("heading", { name: /verification failed/i })).toBeTruthy();
  });
});
