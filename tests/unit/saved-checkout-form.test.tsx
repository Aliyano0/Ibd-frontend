/** A guest's unfinished checkout form is kept in the browser, but never the password in it (spec 072 §4.7) */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCheckoutForm } from "@/app/(protected)/checkout/hooks/useCheckoutForm";
import { CHECKOUT_FORM_KEY, purgeSavedGuestPassword } from "@/lib/savedCheckoutForm";

const original = Object.getOwnPropertyDescriptor(window, "localStorage")!;
let saved: Record<string, string>;
let full = false;

beforeEach(() => {
  saved = {};
  full = false;
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (name: string) => saved[name] ?? null,
      setItem: (name: string, value: string) => {
        if (full) throw new DOMException("full", "QuotaExceededError");
        saved[name] = value;
      },
      removeItem: (name: string) => {
        delete saved[name];
      },
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(window, "localStorage", original);
});

const oldForm = JSON.stringify({
  shipping: { fullName: "Aisha", city: "Lahore" },
  guest: { createAccount: true, password: "secret-123", honeypot: "" },
});

describe("the saved checkout form", () => {
  it("has what a guest typed, without the password; the page itself keeps it for the order", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCheckoutForm(false));
    // The empty form is saved half a second after the page opens, before anybody has typed
    act(() => void vi.advanceTimersByTime(1000));
    act(() => {
      result.current.updateField("shipping", "fullName", "Aisha");
      result.current.updateField("guest", "createAccount", true);
      result.current.updateField("guest", "password", "secret-123");
    });
    act(() => void vi.advanceTimersByTime(1000));
    expect(JSON.parse(saved[CHECKOUT_FORM_KEY]!)).toMatchObject({
      shipping: { fullName: "Aisha" },
      guest: { createAccount: true, password: "" },
    });
    expect(JSON.stringify(saved)).not.toContain("secret-123");
    expect(result.current.formData.guest.password).toBe("secret-123");
  });
});

describe("a password saved by an older version", () => {
  it("is removed on the next visit, and the address stays", () => {
    saved[CHECKOUT_FORM_KEY] = oldForm;
    purgeSavedGuestPassword();
    expect(JSON.parse(saved[CHECKOUT_FORM_KEY]!)).toEqual({
      shipping: { fullName: "Aisha", city: "Lahore" },
      guest: { createAccount: true, password: "", honeypot: "" },
    });
  });

  it("goes even when the browser's storage is full or the form cannot be read", () => {
    saved[CHECKOUT_FORM_KEY] = oldForm;
    full = true;
    purgeSavedGuestPassword();
    expect(saved).toEqual({});
    saved[CHECKOUT_FORM_KEY] = '{"guest":{"password":"secret-123"';
    purgeSavedGuestPassword();
    expect(saved).toEqual({});
  });

  it("nothing else is touched", () => {
    purgeSavedGuestPassword();
    expect(saved).toEqual({});
    const clean = JSON.stringify({ shipping: { city: "Quetta" }, guest: { password: "" } });
    saved[CHECKOUT_FORM_KEY] = clean;
    purgeSavedGuestPassword();
    expect(saved[CHECKOUT_FORM_KEY]).toBe(clean);
  });
});
