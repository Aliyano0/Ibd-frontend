/**
 * Spec 055 §19: the footer names online payment only while the backend has it switched on.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { SITE_CREDIT } from "@/lib/business";

const getXpayAvailability = vi.fn();
vi.mock("@/app/actions/payment", () => ({
  getXpayAvailability: (...args: unknown[]) => getXpayAvailability(...args),
}));

const { default: Footer } = await import("@/components/Footer");
const { footerOnlineLabel } = await import("@/lib/securePayments");

const config = (over: Record<string, unknown> = {}) =>
  ({ enabled: true, unavailable: false, methods: ["jazzcash", "card"], ...over }) as Parameters<
    typeof footerOnlineLabel
  >[0];

describe("footerOnlineLabel", () => {
  it("names the methods that are on, cards first", () => {
    expect(footerOnlineLabel(config())).toBe("Cards & JazzCash");
    expect(footerOnlineLabel(config({ methods: ["card"] }))).toBe("Cards");
    expect(footerOnlineLabel(config({ methods: [] }))).toBe("Cards & JazzCash");
  });

  it("says nothing when online payment is off or there is no answer", () => {
    expect(footerOnlineLabel(config({ enabled: false }))).toBeNull();
    expect(footerOnlineLabel(null)).toBeNull();
    expect(footerOnlineLabel(undefined)).toBeNull();
  });

  it("keeps naming it through a short outage, since the footer is cached for a day", () => {
    expect(footerOnlineLabel(config({ unavailable: true }))).toBe("Cards & JazzCash");
  });
});

describe("<Footer />", () => {
  beforeEach(() => getXpayAvailability.mockReset());

  it("lists cards and JazzCash while online payment is on", async () => {
    getXpayAvailability.mockResolvedValue(config());
    render(await Footer());
    expect(screen.getByText("Cards & JazzCash")).toBeInTheDocument();
  });

  it.each([
    ["off", config({ enabled: false })],
    ["unknown", null],
  ])("lists only cash and bank transfer while it is %s", async (_label, answer) => {
    getXpayAvailability.mockResolvedValue(answer);
    render(await Footer());
    expect(screen.getByText("Cash on delivery")).toBeInTheDocument();
    expect(screen.getByText("Bank transfer")).toBeInTheDocument();
    expect(screen.queryByText(/JazzCash|Cards/)).not.toBeInTheDocument();
  });

  it("credits the developer with a link that opens in a new tab", async () => {
    getXpayAvailability.mockResolvedValue(null);
    render(await Footer());
    const link = screen.getByRole("link", { name: SITE_CREDIT.name });
    expect(link).toHaveAttribute("href", SITE_CREDIT.href);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  // A shorter life or no tag here would apply to every page of the site (spec 047).
  it("asks for an answer that lasts a day and is cleared by a switch save", async () => {
    getXpayAvailability.mockResolvedValue(null);
    await Footer();
    expect(getXpayAvailability).toHaveBeenCalledWith(86_400, ["store-settings"]);
  });
});
