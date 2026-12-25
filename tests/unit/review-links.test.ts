/** Spec 074 §4, §5: the WhatsApp message and phone formats, and what a quick link sends to the server. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reviewLinkMessage, reviewSourceLabel } from "@/lib/reviewLinks";
import { customerWhatsAppUrl, whatsAppDigits } from "@/lib/whatsapp";

const apiClient = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({ apiClient }));
import { createQuickReviewLink } from "@/app/actions/reviewLinks";

const link = {
  url: "https://iqbalbookdepot.com/review/abc_-123",
  // 23:30 UTC on the 23rd is already the 24th in Pakistan
  expiresAt: "2027-01-23T23:30:00.000Z",
  customerName: "Sara Khan",
};

describe("review link message", () => {
  it("greets by name, holds the link and the Pakistan date", () => {
    expect(reviewLinkMessage(link, "order")).toBe(
      "Assalam o Alaikum Sara Khan, thank you for shopping at Iqbal Book Depot. We would love to know what you think of your order.\n" +
        "You can leave a review here: https://iqbalbookdepot.com/review/abc_-123\n" +
        "The link works until 24 January.",
    );
  });

  it("works without a name, and says purchase for a quick link", () => {
    const text = reviewLinkMessage({ ...link, customerName: null }, "purchase");
    expect(text).toMatch(/^Assalam o Alaikum, thank you/);
    expect(text).toContain("think of your purchase.");
  });

  it("puts the whole message in the WhatsApp address", () => {
    const text = reviewLinkMessage({ ...link, customerName: "Ali & Sons #1" }, "order");
    const url = new URL(customerWhatsAppUrl("0300 1234567", text));
    expect(url.pathname).toBe("/923001234567");
    expect(url.searchParams.get("text")).toBe(text);
  });
});

describe("whatsAppDigits", () => {
  it.each([
    ["0300 1234567", "923001234567"],
    ["+92 300-1234567", "923001234567"],
    ["923001234567", "923001234567"],
    ["0092 300 1234567", "923001234567"],
    ["300 1234567", "923001234567"],
  ])("%s → %s", (phone, digits) => expect(whatsAppDigits(phone)).toBe(digits));
});

describe("reviewSourceLabel", () => {
  it("names the source and who made the link; nothing from an older backend", () => {
    expect(reviewSourceLabel({ source: "QUICK_LINK", linkCreatedBy: "Aliyan" })).toBe(
      "Quick link made by Aliyan, no order",
    );
    expect(reviewSourceLabel({ source: "STAFF_LINK", linkCreatedBy: null })).toBe("Order link");
    expect(reviewSourceLabel({ source: "EMAIL_LINK" })).toBe("From the review email");
    expect(reviewSourceLabel({})).toBeNull();
  });
});

describe("createQuickReviewLink", () => {
  beforeEach(() => apiClient.mockReset().mockResolvedValue({ success: true, data: link }));

  it("sends the name and products only, even if a phone number is passed by mistake", async () => {
    const data = { customerName: "Sara", productIds: ["p1"], phone: "03001234567" };
    await createQuickReviewLink(data);
    const [endpoint, init] = apiClient.mock.calls[0]!;
    expect(endpoint).toBe("/admin/review-links");
    expect(JSON.parse(init.body)).toEqual({ customerName: "Sara", productIds: ["p1"] });
    expect(init).toMatchObject({ method: "POST", requireAuth: true, cache: "no-store" });
  });
});
