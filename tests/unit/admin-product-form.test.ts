import { describe, expect, it } from "vitest";
import { savedLocallyManufactured } from "@/lib/adminProductForm";

// Spec 059: the edit form must open with the saved flag, or the next save clears it.
describe("savedLocallyManufactured", () => {
  it("reads the field the API sends", () => {
    expect(savedLocallyManufactured({ locallyManufactured: true })).toBe(true);
    expect(savedLocallyManufactured({ locallyManufactured: false })).toBe(false);
  });

  it("still accepts the old name and defaults to false", () => {
    expect(
      savedLocallyManufactured({ isLocallyManufactured: true } as unknown as {
        locallyManufactured: boolean;
      }),
    ).toBe(true);
    expect(savedLocallyManufactured({} as { locallyManufactured: boolean })).toBe(false);
  });
});
