"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  cancelReviewLink,
  createOrderReviewLink,
  getOrderReviewLink,
} from "@/app/actions/reviewLinks";
import NewReviewLinkCard from "@/components/admin/NewReviewLinkCard";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { reviewedCount, reviewLinkDate } from "@/lib/reviewLinks";
import type { NewReviewLink, Order, ReviewLinkStatus } from "@/types/api";

/** What staff read above the button. */
function describe(link: ReviewLinkStatus): string {
  const until = link.expiresAt ? reviewLinkDate(link.expiresAt) : "";
  switch (link.state) {
    case "NONE":
      return "Ask the customer for a review. You get a link to send on WhatsApp.";
    case "EMAIL_WAITING":
      return "A review email is planned. A link made here replaces it.";
    case "ACTIVE": {
      const made = link.createdAt ? ` on ${reviewLinkDate(link.createdAt)}` : "";
      const how = link.channel === "EMAIL" ? "Emailed" : `Made by ${link.createdBy ?? "staff"}`;
      return `${how}${made}, works until ${until} · ${reviewedCount(link)}`;
    }
    case "DONE":
      return "Every item is reviewed.";
    case "EXPIRED":
      return `The link stopped working on ${until} · ${reviewedCount(link)}`;
    case "CANCELLED":
      return `The link was cancelled · ${reviewedCount(link)}`;
  }
}

/** The "Review link" block of a delivered order (spec 074 §3). It asks for the state only when the order is opened. */
export default function OrderReviewLink({ order }: { order: Order }) {
  const orderId = order.id;
  const refunded = order.paymentStatus === "REFUNDED";
  const [status, setStatus] = useState<ReviewLinkStatus | null>(null);
  const [loadError, setLoadError] = useState("");
  const [made, setMade] = useState<NewReviewLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<"replace" | "cancel" | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    const response = await answered(getOrderReviewLink(orderId), LOAD_NO_ANSWER);
    if (response.success && response.data) setStatus(response.data);
    else setLoadError("Could not load the review link.");
  }, [orderId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the state when the order is opened
    if (!refunded) void load();
  }, [load, refunded]);

  const create = async () => {
    setBusy(true);
    const response = await answered(createOrderReviewLink(orderId));
    setBusy(false);
    setAsking(null);
    if (response.success && response.data) {
      setMade(response.data);
      void load();
    } else {
      toast.error(response.message || "Could not make the review link");
    }
  };

  const cancel = async () => {
    if (!status?.id) return;
    setBusy(true);
    const response = await answered(cancelReviewLink(status.id));
    setBusy(false);
    setAsking(null);
    if (response.success) {
      setMade(null);
      toast.success("Review link cancelled");
      void load();
    } else {
      toast.error(response.message || "Could not cancel the review link");
    }
  };

  const active = status?.state === "ACTIVE";
  const first = status?.state === "NONE" || status?.state === "EMAIL_WAITING";

  return (
    <section aria-labelledby={`review-link-${orderId}`}>
      <h4
        id={`review-link-${orderId}`}
        className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-3"
      >
        Review link
      </h4>
      <div className="space-y-3 rounded-xl bg-gray-50 p-4">
        {refunded ? (
          <p className="font-body text-sm text-gray-600">
            This order was refunded, so it cannot be reviewed.
          </p>
        ) : (
          <>
            {made && (
              <NewReviewLinkCard
                link={made}
                phone={order.shippingAddress?.phoneNumber || order.guestPhone || ""}
                about="order"
              />
            )}
            {loadError ? (
              <div role="alert" className="flex flex-wrap items-center gap-3">
                <p className="font-body text-sm text-red-700">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="min-h-11 font-body text-sm font-bold text-ibd-navy underline"
                >
                  Try again
                </button>
              </div>
            ) : !status ? (
              <p className="font-body text-sm text-gray-500" aria-busy="true">
                Loading…
              </p>
            ) : (
              <>
                <p className="font-body text-sm text-gray-600">{describe(status)}</p>
                {status.state !== "DONE" && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => (active ? setAsking("replace") : void create())}
                      className={`min-h-11 flex-1 rounded-xl px-4 py-2 font-body text-sm font-bold disabled:opacity-50 ${
                        active
                          ? "border border-gray-300 bg-white text-ibd-dark hover:bg-gray-100"
                          : "bg-ibd-navy text-white hover:bg-ibd-dark"
                      }`}
                    >
                      {busy && !asking
                        ? "Making the link…"
                        : first
                          ? "Create review link"
                          : "Make a new link"}
                    </button>
                    {active && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setAsking("cancel")}
                        className="min-h-11 flex-1 rounded-xl border border-red-200 bg-white px-4 py-2 font-body text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Cancel link
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={asking === "replace"}
        title="Make a new link?"
        message="The link the customer already has stops working. Reviews already sent are kept."
        confirmLabel="Make a new link"
        busy={busy}
        onConfirm={() => void create()}
        onCancel={() => setAsking(null)}
      />
      <ConfirmDialog
        open={asking === "cancel"}
        title="Cancel this link?"
        message="It stops working at once. Reviews already sent are kept."
        confirmLabel="Cancel link"
        cancelLabel="Keep it"
        tone="red"
        busy={busy}
        onConfirm={() => void cancel()}
        onCancel={() => setAsking(null)}
      />
    </section>
  );
}
