/** Spec 072 §4.12: an account made at checkout must be confirmed by email first, and the pages say so */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import authConfig from "@/auth.config";
import { backendFetch } from "@/lib/backend-fetch";
import { OrderSuccess } from "@/app/(protected)/checkout/components/OrderSuccess";

vi.mock("@/lib/backend-fetch", () => ({ backendFetch: vi.fn() }));

type Provider = { id?: string; options?: { authorize?: (input: unknown) => Promise<unknown> } };
const authorize = (authConfig.providers as unknown as Provider[]).find(
  (provider) => (provider.options as { id?: string })?.id !== "google-oauth",
)!.options!.authorize!;
const signIn = () => authorize({ email: "a@example.test", password: "RightPass1!" });
const refuse = (message: string) =>
  vi.mocked(backendFetch).mockResolvedValue(Response.json({ message }, { status: 401 }) as never);

describe("signing in", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => undefined));

  it("tells an unconfirmed address apart from a wrong password", async () => {
    refuse("Please verify your email before logging in");
    await expect(signIn()).rejects.toMatchObject({ code: "email_not_verified" });
    refuse("Invalid email or password");
    await expect(signIn()).resolves.toBeNull();
  });
});

describe("the order confirmation", () => {
  it("names the address to confirm only when an account was made", () => {
    const { rerender } = render(<OrderSuccess orderNumber="IBD-1" isAuthenticated={false} />);
    expect(screen.queryByText(/Your account is ready/)).toBeNull();
    rerender(<OrderSuccess orderNumber="IBD-1" isAuthenticated={false} accountEmail="a@b.test" />);
    expect(screen.getByText("a@b.test")).toBeInTheDocument();
  });
});
