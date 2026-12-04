/**
 * Spec 055: the profile API takes a phone only as `+923001234567`, while registration accepts and stores any
 * spelling. Sending the field as typed made the whole profile, name included, impossible to save.
 */
import { describe, expect, it } from "vitest";
import { apiPhone, checkProfileForm } from "@/lib/profileForm";

describe("phone numbers as shoppers write them", () => {
  it.each([
    ["03001234567", "+923001234567"],
    ["0300 123-4567", "+923001234567"],
    ["+92 300 123 4567", "+923001234567"],
    ["+92 (0)300 1234567", "+923001234567"],
    ["0092 300 1234567", "+923001234567"],
    ["923001234567", "+923001234567"],
    ["3001234567", "+923001234567"],
    ["021 34567890", "+922134567890"],
    ["+44 20 7946 0958", "+442079460958"],
  ])("reads %s", (typed, phone) => {
    expect(apiPhone(typed)).toBe(phone);
  });

  it.each(["", "abc", "0300 12", "12345", "+92 300 12345678901", "0300-ABCDEFG", "+0 123456789"])(
    "refuses %s",
    (typed) => {
      expect(apiPhone(typed)).toBeNull();
    },
  );
});

describe("what the settings form sends", () => {
  it("saves a changed name for an account that stored its phone the local way", () => {
    const checked = checkProfileForm(
      { name: " Ayesha Khan ", phone: "03001234567" },
      "03001234567",
    );
    expect(checked).toEqual({
      errors: {},
      data: { fullName: "Ayesha Khan", phoneNumber: "+923001234567" },
    });
  });

  it("leaves the phone out when the account has none", () => {
    expect(checkProfileForm({ name: "Ayesha", phone: "  " }, "").data).toEqual({
      fullName: "Ayesha",
    });
  });

  it("does not let an untouched unreadable phone block a change of name", () => {
    expect(checkProfileForm({ name: "Ayesha", phone: "ask me" }, "ask me").data).toEqual({
      fullName: "Ayesha",
    });
  });

  it("names the field that is wrong, and sends nothing", () => {
    const short = checkProfileForm({ name: "A", phone: "" }, "");
    expect(short.data).toBeUndefined();
    expect(short.errors.name).toMatch(/at least 2/);

    const typo = checkProfileForm({ name: "Ayesha", phone: "0300 12" }, "+923001234567");
    expect(typo.data).toBeUndefined();
    expect(typo.errors).toEqual({ phone: expect.stringMatching(/like 0300 1234567/) });
  });

  it("does not pretend to erase a saved number", () => {
    const erased = checkProfileForm({ name: "Ayesha", phone: "" }, "+923001234567");
    expect(erased.data).toBeUndefined();
    expect(erased.errors.phone).toMatch(/can't be left empty/);
  });
});
