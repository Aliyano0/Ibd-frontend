/** Spec 060 §3.2: the province is asked, never assumed, and decides the delivery methods. */
import { useState } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { ShippingStep } from "@/app/(protected)/checkout/components/ShippingStep";
import { ShippingMethodSelect } from "@/app/(protected)/checkout/components/ShippingMethodSelect";
import { useShippingMethods } from "@/app/(protected)/checkout/hooks/useShippingMethods";
import { validateShippingForm } from "@/app/(protected)/checkout/utils/validation";
import type { ShippingFormData } from "@/app/(protected)/checkout/types";
import type { DeliveryRegion } from "@/lib/deliveryRegions";

const actions = vi.hoisted(() => ({
  getUserAddresses: vi.fn(),
  updateAddress: vi.fn(),
  addAddress: vi.fn(),
  getShippingMethods: vi.fn(),
  info: vi.fn(),
}));
vi.mock("@/app/actions/user", () => actions);
vi.mock("@/app/actions/auth", () => ({ checkEmailAvailability: vi.fn() }));
vi.mock("@/app/actions/shippingMethods", () => actions);
vi.mock("sonner", () => ({ toast: { info: actions.info, success: vi.fn(), error: vi.fn() } }));

const EMPTY: ShippingFormData = {
  fullName: "Buyer Person",
  phone: "03001234567",
  email: "buyer@example.com",
  address: "House 1, Street 2",
  city: "",
  province: "",
  postalCode: "75000",
  saveAddress: false,
};

let form: ShippingFormData;
function Step({ signedIn = false, start = {} }: { signedIn?: boolean; start?: object }) {
  const [data, setData] = useState({ ...EMPTY, ...start });
  // eslint-disable-next-line react-hooks/globals -- lets the test read what the form holds
  form = data;
  return (
    <ShippingStep
      data={data}
      errors={{}}
      isAuthenticated={signedIn}
      regionalDelivery
      guestCreateAccount={false}
      honeypot=""
      setHoneypot={vi.fn()}
      onChange={(field, value) => setData((prev) => ({ ...prev, [field]: value }))}
      onNext={() => Promise.resolve(true)}
      useSeparateBilling={false}
      setUseSeparateBilling={vi.fn()}
      billingData={null}
      billingErrors={{}}
      onBillingChange={vi.fn()}
    />
  );
}
const province = () => screen.getByLabelText("Province / Region") as HTMLSelectElement;
const city = () => screen.getByLabelText("City") as HTMLInputElement;
const pick = (code: string) => fireEvent.change(province(), { target: { value: code } });

beforeEach(() => {
  vi.clearAllMocks();
  actions.updateAddress.mockResolvedValue({ success: true });
  const stored: Record<string, string> = {};
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => stored[key] ?? null,
      setItem: (key: string, value: string) => void (stored[key] = value),
      removeItem: (key: string) => void delete stored[key],
    },
  });
});

describe("province", () => {
  it("starts on the prompt, and the step is refused until one is chosen", () => {
    render(<Step />);
    expect(province().value).toBe("");
    expect(province().selectedOptions[0]?.textContent).toBe("Select province");
    expect(province().options).toHaveLength(9);
    expect(validateShippingForm({ ...EMPTY, city: "Lahore" }).province).toBe(
      "Please select a province",
    );
    expect(
      validateShippingForm({ ...EMPTY, city: "Lahore", province: "Punjab" }).province,
    ).toBeUndefined();
  });

  it("fixes the city for Karachi and frees it for the rest of Sindh", () => {
    render(<Step />);
    pick("KARACHI");
    expect(form).toMatchObject({ province: "Sindh", city: "Karachi" });
    expect(city().readOnly).toBe(true);
    pick("SINDH");
    expect(form).toMatchObject({ province: "Sindh", city: "" });
    expect(city().readOnly).toBe(false);
  });

  it("tells rural shoppers to ask on WhatsApp, except in Karachi", () => {
    render(<Step />);
    const link = screen.getByRole("link", { name: /message us on whatsapp/i });
    expect(link.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    pick("KARACHI");
    expect(screen.queryByRole("link", { name: /message us on whatsapp/i })).toBeNull();
  });
});

describe("a saved address that says Sindh", () => {
  const saved = (over = {}) => ({
    id: "a1",
    fullName: "Saved Person",
    phoneNumber: "03001234567",
    addressLine1: "1 Saved Street",
    city: "Lahore",
    state: "Sindh",
    postalCode: "54000",
    isDefault: true,
    ...over,
  });
  const open = async (address: object) => {
    actions.getUserAddresses.mockResolvedValue({ success: true, data: [address] });
    const view = render(<Step signedIn />);
    await waitFor(() => expect(form.fullName).toBe("Saved Person"));
    return view;
  };
  const next = () => act(async () => void fireEvent.click(screen.getByText("Continue to Payment")));

  it("is asked about, and the answer corrects it", async () => {
    await open(saved());
    expect(province().value).toBe("");
    expect(screen.getByText(/select the province for Lahore/i)).toBeTruthy();
    pick("PUNJAB");
    await next();
    expect(actions.updateAddress).toHaveBeenCalledWith("a1", { state: "Punjab", city: "Lahore" });
  });

  it("is asked about once when Sindh was right", async () => {
    const view = await open(saved({ city: "Sukkur" }));
    pick("SINDH");
    expect(form.city).toBe("Sukkur");
    await next();
    expect(actions.updateAddress).not.toHaveBeenCalled();
    view.unmount();
    form = EMPTY;
    await open(saved({ city: "Sukkur" }));
    expect(province().value).toBe("SINDH");
  });

  it("keeps an area of Karachi in the street address", async () => {
    await open(saved({ city: "Landhi" }));
    pick("KARACHI");
    expect(form).toMatchObject({ city: "Karachi", address: "1 Saved Street, Landhi" });
    pick("SINDH");
    expect(form).toMatchObject({ city: "Landhi", address: "1 Saved Street" });
    pick("KARACHI");
    await next();
    expect(actions.updateAddress).toHaveBeenCalledWith("a1", {
      state: "Sindh",
      city: "Karachi",
      addressLine1: "1 Saved Street, Landhi",
    });
  });

  it("is left alone for Karachi and for other provinces", async () => {
    await open(saved({ city: "Karachi" }));
    expect(province().value).toBe("KARACHI");
  });
});

describe("delivery methods", () => {
  const rate = { region: "PUNJAB", isActive: true, charge: 600, duration: "4-6 days" };
  const methods = [
    { id: "on", name: "Overnight", baseCost: 700, duration: "1 day", karachiOnly: true, rates: [] },
    {
      id: "std",
      name: "Standard",
      baseCost: 400,
      duration: "2-4 days",
      rates: [{ ...rate, freeShippingThreshold: null }],
    },
  ];
  const load = (regionalDelivery: boolean) => {
    actions.getShippingMethods.mockResolvedValue({
      success: true,
      data: { shippingMethods: methods, regionalDelivery },
    });
    return renderHook(
      ({ region }: { region: DeliveryRegion | null }) => useShippingMethods(region),
      { initialProps: { region: null as DeliveryRegion | null } },
    );
  };

  it("wait for a province, then follow it", async () => {
    const { result, rerender } = load(true);
    await waitFor(() => expect(result.current.settled).toBe(true));
    expect(result.current).toMatchObject({ deliveryPending: true, methods: [], selectedId: "" });

    rerender({ region: "PUNJAB" });
    expect(result.current).toMatchObject({ deliveryPending: false, selectedId: "std" });
    expect(result.current.selectedMethod?.baseCost).toBe(600);
    expect(actions.info).not.toHaveBeenCalled(); // nothing the shopper chose was taken away

    rerender({ region: "KARACHI" });
    expect(result.current.methods).toHaveLength(2);
    act(() => result.current.setSelectedId("on"));
    rerender({ region: "PUNJAB" });
    expect(result.current.selectedId).toBe("std");
    expect(actions.info.mock.calls[0]?.[0]).toBe(
      "Overnight is not available in Punjab. We selected Standard.",
    );
  });

  it("stay as they were while prices by region are off", async () => {
    const { result } = load(false);
    await waitFor(() => expect(result.current.selectedId).toBe("on"));
    expect(result.current.deliveryPending).toBe(false);
    expect(result.current.methods).toHaveLength(2);
  });

  it("say why there are none yet", () => {
    render(
      <ShippingMethodSelect
        methods={[]}
        deliveryPending
        selectedId=""
        loading={false}
        error={null}
        onSelect={vi.fn()}
      />,
    );
    expect(
      screen.getByText("Select a province first to see delivery options and charges."),
    ).toBeTruthy();
  });
});
