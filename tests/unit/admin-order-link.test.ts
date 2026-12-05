/** Spec 059: the order links in the shop's own emails (`/admin/orders?order=`, and the older `/admin/orders/<id>`). */
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { findLinkedOrder, linkedOrderRef } from "@/lib/adminOrderLink";

describe("?order= on the admin order list", () => {
  it.each(["cms0gu8290000015zc7juxtlu", "IBD-QK418", "405da996-d4dd-497a-a398-d6877dc31d8c"])(
    "accepts %s",
    (value) => expect(linkedOrderRef(` ${value} `)).toBe(value),
  );

  it.each([null, "", "../users", "a/b", "x?y=1", "a#b", "%2e%2e", "a".repeat(65)])(
    "refuses %s, which would change the request address",
    (value) => expect(linkedOrderRef(value)).toBeNull(),
  );

  it("finds an order by its id, short number or long reference", () => {
    const orders = [{ id: "id1", orderNumber: "long1", displayNumber: "IBD-A1" }];
    for (const ref of ["id1", "long1", "IBD-A1"]) {
      expect(findLinkedOrder(orders, ref)?.id).toBe("id1");
    }
    expect(findLinkedOrder(orders, "IBD-ZZ")).toBeUndefined();
  });

  it("sends the old per-order address to the list, and leaves the new-order form alone", async () => {
    const rule = (await nextConfig.redirects!()).find((r) => r.destination.includes("?order="));
    expect(rule).toMatchObject({
      source: "/admin/orders/:orderId((?!new$)[^/]+)",
      destination: "/admin/orders?order=:orderId",
      permanent: false,
    });
  });
});
