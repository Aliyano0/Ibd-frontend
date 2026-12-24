/** Spec 072 §4.13: a guest's wishlist was emptied by every page load */
import { render } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useSession } from "next-auth/react";
import { AuthSync } from "@/components/AuthSync";
import { useCartStore } from "@/store/useCartStore";
import { useUserStore } from "@/store/userStore";
import { createMockProduct } from "@/tests/utils";

vi.mock("@/app/actions/cart", () => ({ getCart: vi.fn(async () => ({ success: false })) }));
vi.mock("@/app/actions/user", () => ({}));
vi.mock("@/app/actions/auth", () => ({ getCurrentUser: vi.fn() }));

const saved = () => useCartStore.getState().wishlist.length;

beforeEach(() => {
  vi.mocked(useSession).mockReturnValue({ data: null, status: "unauthenticated" } as never);
  useCartStore.setState({ wishlist: [createMockProduct({ id: "p1" })] as never });
});

it("a guest keeps the wishlist when a page loads", () => {
  useUserStore.setState({ isLoggedIn: false });
  render(<AuthSync />);
  expect(saved()).toBe(1);
});

it("the list of someone who was signed in goes when the session ends", () => {
  useUserStore.setState({ isLoggedIn: true });
  render(<AuthSync />);
  expect(saved()).toBe(0);
  expect(useUserStore.getState().isLoggedIn).toBe(false);
});
