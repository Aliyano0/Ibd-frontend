"use client";

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getCourierNames, saveOrderShipment } from "@/app/actions/admin";
import ShipmentDetails from "@/components/order/ShipmentDetails";
import {
  courierFormFromShipment,
  validateCourierFields,
  type CourierFormValues,
} from "@/lib/courier";
import type { Order } from "@/types/api";

const inputClass =
  "w-full px-3 py-2.5 border border-gray-200 rounded-xl font-body text-sm text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all disabled:opacity-50";

/**
 * Spec 052 §1 — the three courier fields, shared by the own Courier panel and the
 * optional SHIPPED step. Values are controlled by the caller so both paths validate
 * and submit exactly the same shape.
 */
export function CourierFields({
  values,
  onChange,
  names = [],
  idPrefix,
  disabled = false,
  error,
}: {
  values: CourierFormValues;
  onChange: (values: CourierFormValues) => void;
  names?: string[];
  idPrefix: string;
  disabled?: boolean;
  error?: { field: keyof CourierFormValues; message: string } | null;
}) {
  const listId = `${idPrefix}-courier-names`;
  const fieldError = (field: keyof CourierFormValues) =>
    error?.field === field ? (
      <p className="mt-1 font-body text-xs text-red-600" role="alert">
        {error.message}
      </p>
    ) : null;

  return (
    <div className="space-y-3">
      <datalist id={listId}>
        {names.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div className="min-w-0">
        <label
          htmlFor={`${idPrefix}-courierName`}
          className="font-body text-xs font-bold text-gray-500"
        >
          Courier name
        </label>
        <input
          id={`${idPrefix}-courierName`}
          list={listId}
          value={values.courierName}
          onChange={(e) => onChange({ ...values, courierName: e.target.value })}
          maxLength={60}
          disabled={disabled}
          placeholder="e.g. Speedy Courier"
          className={`mt-1 ${inputClass}`}
        />
        {fieldError("courierName")}
      </div>

      <div className="min-w-0">
        <label
          htmlFor={`${idPrefix}-trackingNumber`}
          className="font-body text-xs font-bold text-gray-500"
        >
          Tracking number
        </label>
        <input
          id={`${idPrefix}-trackingNumber`}
          value={values.trackingNumber}
          onChange={(e) => onChange({ ...values, trackingNumber: e.target.value })}
          maxLength={80}
          disabled={disabled}
          placeholder="PK 123-456/7"
          className={`mt-1 ${inputClass}`}
        />
        {fieldError("trackingNumber")}
      </div>

      <div className="min-w-0">
        <label
          htmlFor={`${idPrefix}-trackingUrl`}
          className="font-body text-xs font-bold text-gray-500"
        >
          Tracking link (optional, https:// only)
        </label>
        <input
          id={`${idPrefix}-trackingUrl`}
          type="url"
          value={values.trackingUrl}
          onChange={(e) => onChange({ ...values, trackingUrl: e.target.value })}
          maxLength={2048}
          disabled={disabled}
          placeholder="https://courier.example.com/track/…"
          className={`mt-1 ${inputClass}`}
        />
        {fieldError("trackingUrl")}
      </div>
    </div>
  );
}

/**
 * Spec 052 §1 — a component of its own so the already-large orders page stays readable.
 */
export default function CourierPanel({
  order,
  onSaved,
}: {
  order: Order;
  onSaved: (order: Order) => void;
}) {
  const [values, setValues] = useState<CourierFormValues>(() =>
    courierFormFromShipment(order.shipment),
  );
  const [names, setNames] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field: keyof CourierFormValues; message: string } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    // Only suggestions for the courier field: with no answer there are none
    void answered(getCourierNames(), LOAD_NO_ANSWER).then((response) => {
      if (active && response.success && response.data) setNames(response.data.names);
    });
    return () => {
      active = false;
    };
  }, []);

  const submit = async (newShipment: boolean) => {
    const checked = validateCourierFields(values);
    if (!checked.valid) {
      setError({ field: checked.field, message: checked.message });
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const response = await saveOrderShipment(order.id, checked.value, newShipment);
      if (response.success && response.data) {
        onSaved(response.data);
        setValues(courierFormFromShipment(response.data.shipment));
        toast.success(newShipment ? "Re-send recorded" : "Courier details saved");
      } else {
        toast.error(response.message || "Could not save the courier details");
      }
    } catch {
      toast.error("Could not save the courier details");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-xl border border-gray-200 bg-ibd-cream/40 p-4">
      <h4 className="font-body font-bold text-xs uppercase tracking-widest text-gray-400">
        Courier
      </h4>

      {order.shipment ? (
        <ShipmentDetails shipment={order.shipment} />
      ) : (
        <p className="font-body text-sm text-gray-500">No courier details recorded yet.</p>
      )}

      <CourierFields
        values={values}
        onChange={(next) => {
          setValues(next);
          setError(null);
        }}
        names={names}
        idPrefix={`courier-${order.id}`}
        disabled={busy}
        error={error}
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => void submit(false)}
          disabled={busy}
          className="min-h-11 flex-1 rounded-xl bg-ibd-navy px-4 py-2 font-body font-bold text-sm text-white hover:bg-ibd-dark disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save courier details"}
        </button>
        <button
          type="button"
          onClick={() => void submit(true)}
          disabled={busy || !order.shipment}
          title={order.shipment ? undefined : "Save the first shipment before recording a re-send"}
          className="min-h-11 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2 font-body font-bold text-sm text-ibd-navy hover:bg-gray-50 disabled:opacity-50"
        >
          Sent again
        </button>
      </div>
    </section>
  );
}
