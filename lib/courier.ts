import type { Shipment, ShipmentInput } from "@/types/api";

/**
 * Spec 052 §3 — the storefront's copy of the shipment form rules (backend 055 §5).
 * Keeping them here means the admin panel can reject a bad value before the round trip;
 * the backend remains the authority and validates the same rules again.
 */
export interface CourierFormValues {
  courierName: string;
  trackingNumber: string;
  trackingUrl: string;
}

export type CourierValidation =
  | { valid: true; value: ShipmentInput }
  | { valid: false; field: keyof CourierFormValues; message: string };

export const emptyCourierForm = (): CourierFormValues => ({
  courierName: "",
  trackingNumber: "",
  trackingUrl: "",
});

export const courierFormFromShipment = (
  shipment: (Shipment | ShipmentInput) | null | undefined,
): CourierFormValues => ({
  courierName: shipment?.courierName ?? "",
  trackingNumber: shipment?.trackingNumber ?? "",
  trackingUrl: shipment?.trackingUrl ?? "",
});

/** Only absolute https addresses with no whitespace may become a link (backend 055 §5). */
export const isHttpsUrl = (url: string | null | undefined): url is string =>
  typeof url === "string" && /^https:\/\/\S+$/i.test(url.trim());

/** True when the optional SHIPPED-step fields were touched at all. */
export const hasAnyCourierField = (values: CourierFormValues): boolean =>
  Boolean(values.courierName.trim() || values.trackingNumber.trim() || values.trackingUrl.trim());

export const validateCourierFields = (values: CourierFormValues): CourierValidation => {
  const courierName = values.courierName.trim();
  const trackingNumber = values.trackingNumber.trim();
  const trackingUrl = values.trackingUrl.trim();

  if (courierName.length < 1 || courierName.length > 60) {
    return { valid: false, field: "courierName", message: "Courier name must be 1–60 characters" };
  }
  if (
    trackingNumber.length < 1 ||
    trackingNumber.length > 80 ||
    !/^[A-Za-z0-9 /-]+$/.test(trackingNumber)
  ) {
    return {
      valid: false,
      field: "trackingNumber",
      message: "Use 1–80 letters, numbers, spaces, '-' and '/' only",
    };
  }
  if (trackingUrl) {
    if (trackingUrl.length > 2048 || !isHttpsUrl(trackingUrl)) {
      return {
        valid: false,
        field: "trackingUrl",
        message: "Tracking link must be an https:// address (no spaces)",
      };
    }
  }

  return {
    valid: true,
    value: trackingUrl
      ? { courierName, trackingNumber, trackingUrl }
      : { courierName, trackingNumber },
  };
};
