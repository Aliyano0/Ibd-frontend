/**
 * Meta Pixel helpers (frontend spec 071). The module reads the ID and NODE_ENV once at load, so each case that
 * needs the Pixel on stubs the environment and imports a fresh copy.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PIXEL_ID = "1214413414661897";

async function loadPixel(env: { id?: string; nodeEnv?: string } = {}) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", env.nodeEnv ?? "production");
  vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", env.id ?? PIXEL_ID);
  return import("@/lib/metaPixel");
}

function setPath(path: string) {
  window.history.replaceState(null, "", path);
}

beforeEach(() => {
  delete window.fbq;
  delete window.__ibdPixelQueue;
  window.sessionStorage.clear();
  setPath("/");
});

afterEach(() => {
  vi.unstubAllEnvs();
  delete window.fbq;
  delete window.__ibdPixelQueue;
});

describe("switch (D5)", () => {
  it("is on only in a production build with a numeric ID", async () => {
    expect((await loadPixel()).META_PIXEL_ENABLED).toBe(true);
    expect((await loadPixel({ nodeEnv: "development" })).META_PIXEL_ENABLED).toBe(false);
    expect((await loadPixel({ nodeEnv: "test" })).META_PIXEL_ENABLED).toBe(false);
    expect((await loadPixel({ id: "" })).META_PIXEL_ENABLED).toBe(false);
    expect((await loadPixel({ id: "off" })).META_PIXEL_ENABLED).toBe(false);
    expect((await loadPixel({ id: `'${PIXEL_ID}'` })).META_PIXEL_ENABLED).toBe(false);
    expect((await loadPixel({ id: ` ${PIXEL_ID} ` })).META_PIXEL_ID).toBe(PIXEL_ID);
  });

  it("sends nothing when off", async () => {
    const { trackPixel } = await loadPixel({ id: "" });
    const fbq = vi.fn();
    window.fbq = fbq;
    expect(trackPixel("PageView")).toBeNull();
    expect(fbq).not.toHaveBeenCalled();
    expect(window.__ibdPixelQueue).toBeUndefined();
  });
});

describe("trackPixel", () => {
  it("calls fbq with an eventID once the base code has run", async () => {
    const { trackPixel } = await loadPixel();
    const fbq = vi.fn();
    window.fbq = fbq;
    const id = trackPixel("Lead", { content_category: "bulk" });
    expect(id).toBeTruthy();
    expect(fbq).toHaveBeenCalledWith(
      "track",
      "Lead",
      { content_category: "bulk" },
      { eventID: id },
    );
  });

  it("queues events fired before the base code, in order", async () => {
    const { trackPixel } = await loadPixel();
    trackPixel("PageView", {}, "a");
    trackPixel("ViewContent", { value: 1 }, "b");
    expect(window.__ibdPixelQueue).toEqual([
      ["track", "PageView", {}, { eventID: "a" }],
      ["track", "ViewContent", { value: 1 }, { eventID: "b" }],
    ]);
  });

  it("never sends from /admin (D1)", async () => {
    const { trackPixel } = await loadPixel();
    const fbq = vi.fn();
    window.fbq = fbq;
    for (const path of ["/admin", "/admin/orders", "/admin/products/new"]) {
      setPath(path);
      expect(trackPixel("PageView")).toBeNull();
    }
    setPath("/administrators-guide");
    expect(trackPixel("PageView")).not.toBeNull();
    expect(fbq).toHaveBeenCalledTimes(1);
  });

  it("never throws when fbq does", async () => {
    const { trackPixel } = await loadPixel();
    window.fbq = vi.fn(() => {
      throw new Error("blocked");
    });
    expect(() => trackPixel("PageView")).not.toThrow();
  });
});

describe("event data", () => {
  it("builds contents from cart lines and kits, adding up variants of one product", async () => {
    const { contentsFromCart, basketParams } = await loadPixel();
    const contents = contentsFromCart(
      [
        { id: "p1", quantity: 2, priceValue: 150 },
        { id: "p1", quantity: 1, priceValue: 150 },
        { id: "temp-123-p2", quantity: 1, priceValue: 99 },
        { id: "p3", quantity: 0, priceValue: 10 },
      ],
      [{ kitId: "k1", quantity: 1, price: 1200.555 }],
    );
    expect(contents).toEqual([
      { id: "p1", quantity: 3, item_price: 150 },
      { id: "k1", quantity: 1, item_price: 1200.56 },
    ]);
    expect(basketParams(contents, 1650.5)).toEqual({
      content_type: "product",
      contents,
      content_ids: ["p1", "k1"],
      num_items: 4,
      value: 1650.5,
      currency: "PKR",
    });
  });

  it("gives AddToCart the line value and ViewContent one unit", async () => {
    const { trackAddToCart, trackViewContent } = await loadPixel();
    const fbq = vi.fn();
    window.fbq = fbq;
    trackAddToCart({ id: "p1", name: "Gel pen", category: "Pens" }, 3, 45);
    trackViewContent({ id: "p1", name: "Gel pen" }, "45" as unknown as number);
    expect(fbq.mock.calls[0][1]).toBe("AddToCart");
    expect(fbq.mock.calls[0][2]).toMatchObject({
      content_ids: ["p1"],
      contents: [{ id: "p1", quantity: 3, item_price: 45 }],
      content_name: "Gel pen",
      content_category: "Pens",
      value: 135,
      currency: "PKR",
    });
    expect(fbq.mock.calls[1][1]).toBe("ViewContent");
    expect(fbq.mock.calls[1][2]).toMatchObject({ value: 45, contents: [{ quantity: 1 }] });
    expect(fbq.mock.calls[1][2]).not.toHaveProperty("content_category");
  });

  it("sends nothing for an add with no quantity", async () => {
    const { trackAddToCart } = await loadPixel();
    const fbq = vi.fn();
    window.fbq = fbq;
    expect(trackAddToCart({ id: "p1" }, 0, 45)).toBeNull();
    expect(fbq).not.toHaveBeenCalled();
  });
});

describe("trackPurchase", () => {
  it("sends the customer's order number as order_id, keeping the internal id in the eventID", async () => {
    const { trackPurchase } = await loadPixel();
    const fbq = vi.fn();
    window.fbq = fbq;
    trackPurchase("cmx123", [{ id: "p1", quantity: 1, item_price: 10 }], 10, "IBD-CK375");
    expect(fbq.mock.calls[0][2]).toMatchObject({ order_id: "IBD-CK375" });
    expect(fbq.mock.calls[0][3]).toEqual({ eventID: "purchase-cmx123" });
  });

  it("sends once per order with the fixed purchase-<orderNumber> id (D6)", async () => {
    const { trackPurchase } = await loadPixel();
    const fbq = vi.fn();
    window.fbq = fbq;
    const contents = [{ id: "p1", quantity: 2, item_price: 100 }];
    expect(trackPurchase("IBD-1001", contents, 450)).toBe(true);
    expect(trackPurchase("IBD-1001", contents, 450)).toBe(false);
    expect(trackPurchase("IBD-1002", contents, 200)).toBe(true);
    expect(trackPurchase("", contents, 200)).toBe(false);
    expect(trackPurchase(undefined, contents, 200)).toBe(false);
    expect(fbq).toHaveBeenCalledTimes(2);
    expect(fbq.mock.calls[0]).toEqual([
      "track",
      "Purchase",
      expect.objectContaining({ value: 450, currency: "PKR", num_items: 2, order_id: "IBD-1001" }),
      { eventID: "purchase-IBD-1001" },
    ]);
  });
});

describe("contactMethodFor", () => {
  it("knows WhatsApp, phone and email links, and nothing else", async () => {
    const { contactMethodFor } = await loadPixel();
    expect(contactMethodFor("https://wa.me/923332359864?text=hi")).toBe("whatsapp");
    expect(contactMethodFor("https://api.whatsapp.com/send?phone=92")).toBe("whatsapp");
    expect(contactMethodFor("tel:+923001234567")).toBe("phone");
    expect(contactMethodFor("MAILTO:shop@example.com")).toBe("email");
    expect(contactMethodFor("/products")).toBeNull();
    expect(contactMethodFor("https://example.com/wa.me/x")).toBeNull();
    expect(contactMethodFor(null)).toBeNull();
  });
});

describe("pixelBaseCode", () => {
  it("is Meta's snippet: loader, init with matching data, first PageView, then the queue", async () => {
    const { pixelBaseCode } = await loadPixel();
    const code = pixelBaseCode(PIXEL_ID, { em: "a@b.com", external_id: "u1" });
    expect(code).toContain("https://connect.facebook.net/en_US/fbevents.js");
    expect(code).toContain(`fbq('init','${PIXEL_ID}',{"em":"a@b.com","external_id":"u1"});`);
    expect(code).toContain("fbq('track','PageView');");
    expect(code).toContain("__ibdPixelQueue");
    // Meta's history tracking must stay on: turning it off makes the Pixel drop every later PageView (D4)
    expect(code).not.toContain("disablePushState");
    expect(code.indexOf("fbq('init'")).toBeLessThan(code.indexOf("PageView"));
    expect(code.indexOf("PageView")).toBeLessThan(code.indexOf("__ibdPixelQueue"));
  });

  it("cannot be broken out of by user data or a bad ID", async () => {
    const { pixelBaseCode } = await loadPixel();
    const code = pixelBaseCode(PIXEL_ID, { em: "</script><script>alert(1)</script>@x.com" });
    expect(code).not.toContain("</script>");
    expect(pixelBaseCode("1');alert(1);//")).toBe("");
  });

  it("runs: init, first PageView, then the queued events in order", async () => {
    const { pixelBaseCode, trackPixel } = await loadPixel();
    trackPixel("ViewContent", { value: 5 }, "early");
    // jsdom does not fetch the script; the stub records calls in fbq.queue as Meta's does
    document.head.appendChild(document.createElement("script"));
    new Function(pixelBaseCode(PIXEL_ID, {}))();
    const fbq = window.fbq as unknown as { queue: IArguments[] };
    expect(fbq.queue.map((args) => Array.from(args))).toEqual([
      ["init", PIXEL_ID, {}],
      ["track", "PageView"],
      ["track", "ViewContent", { value: 5 }, { eventID: "early" }],
    ]);
    expect(window.__ibdPixelQueue).toEqual([]);
  });
});

describe("leaving the shop for /admin (D1)", () => {
  it("needs a full page load only while the Pixel runs, and only into /admin on this site", async () => {
    const { mustLoadFully } = await loadPixel();
    expect(mustLoadFully("/admin/dashboard")).toBe(false); // no Pixel in this page yet
    window.fbq = vi.fn<(...args: unknown[]) => void>();
    expect(mustLoadFully("/admin")).toBe(true);
    expect(mustLoadFully("/admin/orders?order=1")).toBe(true);
    expect(mustLoadFully(`${window.location.origin}/admin/dashboard`)).toBe(true);
    expect(mustLoadFully("/products")).toBe(false);
    expect(mustLoadFully("/administrators-guide")).toBe(false);
    expect(mustLoadFully("https://example.com/admin")).toBe(false);
    expect(mustLoadFully(null)).toBe(false);
  });

  it("pushes normally unless the target needs a full load", async () => {
    const { pushLeavingPixel } = await loadPixel();
    const router = { push: vi.fn() };
    expect(pushLeavingPixel(router, "/admin/dashboard")).toBe("push"); // no Pixel: in-app as before
    expect(router.push).toHaveBeenCalledWith("/admin/dashboard");
    window.fbq = vi.fn<(...args: unknown[]) => void>();
    expect(pushLeavingPixel(router, "/user")).toBe("push");
    expect(router.push).toHaveBeenCalledTimes(2);
  });
});

describe("addresses with a private code (D10)", () => {
  const PRIVATE = [
    "/review/abc123",
    "/reset-password?token=abc",
    "/verify-email?token=abc",
    "/checkout?resume=abc",
    `/login?callbackUrl=${encodeURIComponent("/checkout?resume=abc")}`,
    `/auth/google/callback?returnTo=${encodeURIComponent("/checkout?resume=abc")}`,
  ];
  const ORDINARY = [
    "/",
    "/reset-password",
    "/checkout",
    "/reviews-guide",
    "/products?search=token",
    "/login?callbackUrl=%2Fcheckout",
    "/track-order?orderNumber=IBD-1",
  ];

  it("recognises them, one level down too", async () => {
    const { hasPrivateAddress } = await import("@/lib/privateAddress");
    for (const address of PRIVATE) expect(hasPrivateAddress(address), address).toBe(true);
    for (const address of ORDINARY) expect(hasPrivateAddress(address), address).toBe(false);
    expect(hasPrivateAddress(null)).toBe(false);
  });

  it("sends and queues nothing from them", async () => {
    const { trackPixel } = await loadPixel();
    for (const path of PRIVATE) {
      setPath(path);
      expect(trackPixel("Contact"), path).toBeNull();
    }
    expect(window.__ibdPixelQueue).toBeUndefined();
  });

  it("needs a full page load to reach them while the Pixel runs", async () => {
    const { mustLoadFully } = await loadPixel();
    window.fbq = vi.fn<(...args: unknown[]) => void>();
    for (const path of PRIVATE) expect(mustLoadFully(path), path).toBe(true);
    for (const path of ORDINARY) expect(mustLoadFully(path), path).toBe(false);
  });

  it("needs a full page load to leave them for an ordinary page, so Back cannot show them to the Pixel", async () => {
    const { mustLoadFully } = await loadPixel();
    setPath("/review/abc123");
    expect(mustLoadFully("/")).toBe(true);
    expect(mustLoadFully("#main-content")).toBe(false);
    expect(mustLoadFully("https://wa.me/923000000000")).toBe(false);
    setPath("/checkout?resume=abc");
    expect(mustLoadFully(PRIVATE[4])).toBe(false); // on to signing in: still private, no Pixel there either
  });

  it("changes nothing when the Pixel is off", async () => {
    const { mustLoadFully } = await loadPixel({ id: "" });
    setPath("/review/abc123");
    expect(mustLoadFully("/")).toBe(false);
  });
});

describe("pixelUserData (D7)", () => {
  it("passes a trimmed lowercase email and the account id, nothing else", async () => {
    const { pixelUserData } = await loadPixel();
    expect(pixelUserData({ email: "  Shop@Example.COM ", id: "u1" })).toEqual({
      em: "shop@example.com",
      external_id: "u1",
    });
    expect(pixelUserData({ email: "not-an-email" })).toEqual({});
    expect(pixelUserData(null)).toEqual({});
  });
});
