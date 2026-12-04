/**
 * Homepage "Pay online, safely" section (spec 047): which methods it names, what it says, and that the
 * owner's env switch (lib/features.ts) is off unless explicitly "true".
 */
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { onlineMethodsToShow } from "@/lib/securePayments";
import SecurePayments from "@/components/home/SecurePayments";

const cfg = (over: Record<string, unknown> = {}) =>
  ({ enabled: true, unavailable: false, methods: ["jazzcash", "card"], ...over }) as Parameters<
    typeof onlineMethodsToShow
  >[0];

describe("onlineMethodsToShow", () => {
  it("names what the backend offers, cards first", () => {
    expect(onlineMethodsToShow(cfg()).map((m) => m.value)).toEqual(["card", "jazzcash"]);
    expect(
      onlineMethodsToShow(cfg({ methods: ["easypaisa", "card"] })).map((m) => m.value),
    ).toEqual(["card", "easypaisa"]);
  });
  it("ignores methods it cannot describe", () => {
    expect(onlineMethodsToShow(cfg({ methods: ["bitcoin", "card"] })).map((m) => m.value)).toEqual([
      "card",
    ]);
  });
  it("falls back to cards and JazzCash when the backend gives no usable answer", () => {
    for (const c of [
      null,
      undefined,
      cfg({ enabled: false }),
      cfg({ unavailable: true }),
      cfg({ methods: [] }),
    ]) {
      expect(onlineMethodsToShow(c).map((m) => m.value)).toEqual(["card", "jazzcash"]);
    }
  });
});

describe("<SecurePayments />", () => {
  it("shows the heading, the methods, XPay and the three reassurances", () => {
    render(<SecurePayments methods={onlineMethodsToShow(cfg())} />);
    expect(screen.getByRole("heading", { name: "Pay online, safely" })).toBeInTheDocument();
    expect(screen.getAllByText("Debit & credit cards").length).toBeGreaterThan(0);
    expect(screen.getAllByText("JazzCash").length).toBeGreaterThan(0);
    expect(screen.getByText("XPay by PostEX")).toBeInTheDocument();
    expect(screen.getByText(/Pay by debit or credit card or JazzCash through/)).toBeInTheDocument();
    expect(screen.getByText(/never see or store your card details/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "How payment works" })).toHaveAttribute("href", "/faq");
  });
  it("only names the methods it is given", () => {
    render(<SecurePayments methods={onlineMethodsToShow(cfg({ methods: ["card"] }))} />);
    expect(screen.queryByText("JazzCash")).not.toBeInTheDocument();
  });
  it("renders nothing without methods", () => {
    const { container } = render(<SecurePayments methods={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("env switch NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  const flag = async (value?: string) => {
    vi.resetModules();
    if (value === undefined) vi.unstubAllEnvs();
    else vi.stubEnv("NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS", value);
    return (await import("@/lib/features")).features.securePayments;
  };
  it('is off by default and for anything but "true"', async () => {
    expect(await flag(undefined)).toBe(false);
    expect(await flag("false")).toBe(false);
    expect(await flag("1")).toBe(false);
  });
  it('is on only for "true"', async () => {
    expect(await flag("true")).toBe(true);
  });
});
