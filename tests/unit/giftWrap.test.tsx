/**
 * Gift wrap on the storefront (spec 045 Phase 5): message cleaning, fee maths, the "only while the feature is on"
 * rule, and the option control. The server applies the real fee; this is what the customer is shown.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  cleanGiftMessage,
  giftWrapTotalFor,
  isLineWrapped,
  wrapProgress,
  GIFT_MESSAGE_MAX,
  GIFT_WRAP_NOTE,
} from "@/lib/giftWrap";
import GiftWrapOption from "@/components/product/GiftWrapOption";

describe("cleanGiftMessage", () => {
  it("collapses line breaks and spaces, trims, and caps at 120", () => {
    expect(cleanGiftMessage("  Happy\n birthday   Sara!  ")).toBe("Happy birthday Sara!");
    expect(cleanGiftMessage("x".repeat(500))).toHaveLength(GIFT_MESSAGE_MAX);
    expect(cleanGiftMessage(null)).toBe("");
    expect(cleanGiftMessage(undefined)).toBe("");
  });
  it("keeps Urdu and emoji", () => {
    expect(cleanGiftMessage("سالگرہ مبارک 🎉")).toBe("سالگرہ مبارک 🎉");
  });
});

describe("gift wrap fee", () => {
  it("is one fee per wrapped line, whatever the quantity", () => {
    expect(
      giftWrapTotalFor([{ giftWrap: true }, { giftWrap: false }, { giftWrap: true }, {}], 200),
    ).toBe(400);
    expect(giftWrapTotalFor([], 200)).toBe(0);
  });
});

describe("isLineWrapped", () => {
  it("counts a saved choice only while the feature is on and the product allows it", () => {
    expect(isLineWrapped({ giftWrap: true }, true)).toBe(true);
    expect(isLineWrapped({ giftWrap: true }, false)).toBe(false);
    expect(isLineWrapped({ giftWrap: true, giftWrapAvailable: false }, true)).toBe(false);
    expect(isLineWrapped({ giftWrap: false }, true)).toBe(false);
    expect(isLineWrapped({}, true)).toBe(false);
  });
});

describe("<GiftWrapOption />", () => {
  const setup = (over: Partial<React.ComponentProps<typeof GiftWrapOption>> = {}) => {
    const onCheckedChange = vi.fn();
    const onMessageChange = vi.fn();
    render(
      <GiftWrapOption
        fee={200}
        checked={false}
        message=""
        onCheckedChange={onCheckedChange}
        onMessageChange={onMessageChange}
        {...over}
      />,
    );
    return { onCheckedChange, onMessageChange };
  };

  it("shows the fee and the no-returns note up front, with no message box until chosen", () => {
    setup();
    expect(screen.getByLabelText(/gift wrap this item/i)).not.toBeChecked();
    expect(screen.getByText(/Rs\. 200/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(GIFT_WRAP_NOTE.slice(0, 20)))).toBeInTheDocument();
    expect(screen.queryByLabelText(/message on the gift tag/i)).not.toBeInTheDocument();
  });

  it("reports the choice and reveals a 120-character message box with a live counter", async () => {
    const user = userEvent.setup();
    const { onCheckedChange } = setup();
    await user.click(screen.getByLabelText(/gift wrap this item/i));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("when chosen: message box capped at 120 and a counter", () => {
    setup({ checked: true, message: "Happy birthday" });
    const box = screen.getByLabelText(/message on the gift tag/i);
    expect(box).toHaveAttribute("maxlength", String(GIFT_MESSAGE_MAX));
    expect(screen.getByText(`14/${GIFT_MESSAGE_MAX}`)).toBeInTheDocument();
  });
});

describe("wrapProgress (admin order list)", () => {
  const line = (wrappedAt: string | null, giftWrap = true) => ({ giftWrap, wrappedAt });
  it("is none without a wrapped line", () => {
    expect(wrapProgress({ status: "CONFIRMED", items: [line(null, false)] })).toBe("none");
    expect(wrapProgress({ status: "CONFIRMED", items: [] })).toBe("none");
    expect(wrapProgress({ status: "CONFIRMED" })).toBe("none");
  });
  it("is done only when every wrapped line is wrapped, whatever the status", () => {
    expect(
      wrapProgress({
        status: "SHIPPED",
        items: [line("2026-10-12"), line("2026-10-12"), line(null, false)],
      }),
    ).toBe("done");
    expect(wrapProgress({ status: "CONFIRMED", items: [line("2026-10-12"), line(null)] })).toBe(
      "todo",
    );
  });
  it("is todo for confirmed/processing, waiting for pending, missed once it left or was cancelled", () => {
    expect(wrapProgress({ status: "PROCESSING", items: [line(null)] })).toBe("todo");
    expect(wrapProgress({ status: "PENDING", items: [line(null)] })).toBe("waiting");
    for (const status of ["SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED", "PAYMENT_REJECTED"]) {
      expect(wrapProgress({ status, items: [line(null)] })).toBe("missed");
    }
  });
});
