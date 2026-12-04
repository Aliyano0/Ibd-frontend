"use client";

/**
 * A customer cancelling their own order: ask first, cancel on the server, then say how it went. The outcome is
 * only called a success when the backend says so.
 */

import { useState } from "react";
import { cancelOrder } from "@/app/actions/orders";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { humanOrderNumber } from "@/lib/orderNumber";
import type { Order } from "@/types/api";

/** The backend requires a reason; staff see it on the order. */
export const CUSTOMER_CANCEL_REASON = "Cancelled by customer";

const FAILED = "We could not cancel this order. Please try again.";

interface CancelOrderDialogsProps {
  /** The order the customer asked to cancel; null when there is none */
  order: Order | null;
  onClose: () => void;
  /** The server answered, either way: the order list should be read again */
  onSettled: () => void;
}

export function CancelOrderDialogs({ order, onClose, onSettled }: CancelOrderDialogsProps) {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{ cancelled: boolean; message: string } | null>(null);

  if (!order) return null;
  const number = humanOrderNumber(order);

  const close = () => {
    setOutcome(null);
    onClose();
  };

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const response = await cancelOrder(order.id, CUSTOMER_CANCEL_REASON);
      setOutcome(
        response.success
          ? { cancelled: true, message: `Order ${number} has been cancelled successfully.` }
          : { cancelled: false, message: response.message || FAILED },
      );
    } catch {
      setOutcome({ cancelled: false, message: FAILED });
    } finally {
      setBusy(false);
      onSettled();
    }
  };

  if (outcome) {
    return (
      <ConfirmDialog
        open
        title={outcome.cancelled ? "Order cancelled" : "Order not cancelled"}
        message={outcome.message}
        confirmLabel="OK"
        hideCancel
        onConfirm={close}
        onCancel={close}
      />
    );
  }

  return (
    <ConfirmDialog
      open
      title="Cancel this order?"
      message={`Order ${number} will be cancelled. This cannot be undone.`}
      confirmLabel="Cancel order"
      cancelLabel="Keep order"
      tone="red"
      busy={busy}
      onConfirm={() => void confirm()}
      onCancel={close}
    />
  );
}
