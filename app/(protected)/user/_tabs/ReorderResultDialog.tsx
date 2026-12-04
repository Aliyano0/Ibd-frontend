"use client";

/** What "Reorder" on the account page managed to do, said in the site's own dialog. */

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export interface ReorderOutcome {
  title: string;
  /** One paragraph per line break */
  message: string;
}

export const REORDER_FAILED: ReorderOutcome = {
  title: "Reorder failed",
  message: "We could not reorder these items. Please try again.",
};

const items = (count: number) => `${count} item${count === 1 ? "" : "s"}`;

export function reorderOutcome(
  added: number,
  needOption: string[],
  unavailable: string[],
  /** Lines the account's cart would not take, each with the server's reason */
  refused: string[] = [],
): ReorderOutcome {
  const parts: string[] = [];
  if (added > 0) parts.push(`${items(added)} added to your cart.`);
  if (needOption.length > 0) {
    parts.push(`Choose a size or colour on the product page for: ${needOption.join(", ")}`);
  }
  if (unavailable.length > 0) {
    parts.push(`${items(unavailable.length)} unavailable: ${unavailable.join(", ")}`);
  }
  if (refused.length > 0) parts.push(`Could not be added: ${refused.join(", ")}`);
  const complete = added > 0 && parts.length === 1;
  return {
    title: complete
      ? "Added to your cart"
      : added > 0
        ? "Some items were added"
        : "Nothing was added to your cart",
    message: parts.join("\n\n") || "All items from this order are currently unavailable.",
  };
}

export function ReorderResultDialog({
  outcome,
  onClose,
}: {
  outcome: ReorderOutcome | null;
  onClose: () => void;
}) {
  if (!outcome) return null;
  return (
    <ConfirmDialog
      open
      title={outcome.title}
      message={outcome.message}
      confirmLabel="OK"
      hideCancel
      onConfirm={onClose}
      onCancel={onClose}
    />
  );
}
