/**
 * Spec 052 §2/§3 — every customer display state, including 375px-safe long numbers
 * and the https-only tracking link.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ShipmentDetails from "@/components/order/ShipmentDetails";

const shipment = {
  courierName: "Speedy Courier",
  trackingNumber: "PK-123456789012345678901234567890",
  trackingUrl: null as string | null,
};

describe("ShipmentDetails", () => {
  it("renders nothing without a shipment", () => {
    const { container } = render(<ShipmentDetails shipment={null} />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByText(/Courier name/)).toBeNull();
  });

  it("shows the courier and a copyable number without a link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(<ShipmentDetails shipment={shipment} />);
    expect(screen.getByText("Speedy Courier")).toBeDefined();
    expect(screen.getByText(shipment.trackingNumber)).toBeDefined();
    expect(screen.queryByRole("link", { name: /Track parcel/i })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Copy tracking number" }));
    expect(writeText).toHaveBeenCalledWith(shipment.trackingNumber);
    expect(await screen.findByText("Copied")).toBeDefined();
  });

  it("links only https addresses, in a new tab with rel hardened", () => {
    const { rerender } = render(
      <ShipmentDetails shipment={{ ...shipment, trackingUrl: "javascript:alert(1)" }} />,
    );
    expect(screen.queryByRole("link", { name: /Track parcel/i })).toBeNull();

    rerender(
      <ShipmentDetails shipment={{ ...shipment, trackingUrl: "https://example.com/t/1" }} />,
    );
    const link = screen.getByRole("link", { name: /Track parcel/i });
    expect(link.getAttribute("href")).toBe("https://example.com/t/1");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("keeps long numbers inside the card (no sideways scrolling)", () => {
    const { container } = render(<ShipmentDetails shipment={shipment} />);
    const card = container.querySelector('[data-testid="shipment-details"]');
    expect(card?.className).toContain("min-w-0");
    expect(card?.className).toContain("overflow-hidden");
    const number = screen.getByText(shipment.trackingNumber);
    expect(number.className).toContain("break-all");
  });
});
