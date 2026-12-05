"use client";

import { useState, useEffect } from "react";
import { humanOrderNumber } from "@/lib/orderNumber";
import { orderItemProductHref, orderItemVariantLabel } from "@/lib/orderItem";
import { formatRs } from "@/lib/shipping";
import { groupOrderLines, orderSummaryRows } from "@/lib/orderPricing";
import {
  OrderKitBlock,
  OrderLineDealNote,
  OrderSummaryRowsView,
} from "@/components/order/OrderPricingParts";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import Image from "next/image";
import { trackGuestOrder } from "@/app/actions/orders";
import { WHATSAPP_MESSAGES, whatsAppUrl } from "@/lib/whatsapp";
import { ReceiptReUploadModal } from "@/app/(protected)/user/ReceiptReUploadModal";
import type { Order } from "@/types/api";
import GiftWrapLine from "@/components/order/GiftWrapLine";
import ShipmentDetails from "@/components/order/ShipmentDetails";

export default function TrackOrderPage() {
  const [email, setEmail] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // Receipt re-upload for rejected bank-transfer payments (Spec 039 — Feature 5)
  const [reUploadOpen, setReUploadOpen] = useState(false);

  // Prefill the order number from /track-order?orderNumber={n}
  // (checkout redirects guests here after a bank-transfer order is placed)
  useEffect(() => {
    const prefill = new URLSearchParams(window.location.search).get("orderNumber");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the address after mount, so the server HTML stays static
    if (prefill) setOrderNumber(prefill);
  }, []);

  const handleTrack = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await trackGuestOrder(email, orderNumber);

      if (response.success && response.data) {
        setOrder(response.data);
      } else {
        setError(response.message || "Order not found");
      }
    } catch {
      setError("Failed to track order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "DELIVERED":
        return "bg-green-500";
      case "CANCELLED":
      case "REFUNDED":
      case "PAYMENT_REJECTED":
        return "bg-red-500";
      case "SHIPPED":
        return "bg-blue-500";
      default:
        return "bg-yellow-500";
    }
  };

  /**
   * Bank-transfer-aware status badge (Spec 039 — Feature 5):
   * PENDING bank-transfer orders → "Payment Verification Pending",
   * rejected payments → "Payment Rejected".
   */
  const getStatusLabel = (o: Order) => {
    if (o.status === "PENDING" && o.paymentMethod === "BANK_TRANSFER") {
      return "Payment Verification Pending";
    }
    if (o.status === "PAYMENT_REJECTED") {
      return "Payment Rejected";
    }
    return o.status.replace("_", " ");
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* Header */}
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 [&_a]:tap-link font-body text-xs text-white/60 mb-4"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-white">Track Order</span>
          </nav>
          <h1 className="font-heading text-white text-3xl md:text-4xl">Track Your Order</h1>
        </div>
      </div>

      <div className="max-w-180 mx-auto px-6 py-10">
        {!order ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100"
          >
            <p className="font-body text-gray-600 mb-6">
              Enter your email and order number to track your order status.
            </p>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="page-email-address"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-2"
                >
                  Email Address
                </label>
                <input
                  id="page-email-address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl font-body focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all"
                />
              </div>

              <div>
                <label
                  htmlFor="page-order-number"
                  className="block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-2"
                >
                  Order Number
                </label>
                <input
                  id="page-order-number"
                  type="text"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. IBD-QK418"
                  aria-describedby="order-number-help"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl font-body focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all"
                />
                <p id="order-number-help" className="font-body mt-2 text-xs text-gray-500">
                  Your order number (like IBD-QK418) is in the confirmation email we sent you.
                  Can&apos;t find it?{" "}
                  <a
                    href={whatsAppUrl(WHATSAPP_MESSAGES.trackOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap-link font-semibold text-ibd-navy underline"
                  >
                    Message us on WhatsApp
                  </a>
                  .
                </p>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl"
                  >
                    <svg
                      className="w-4 h-4 text-red-500 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                      />
                    </svg>
                    <p className="font-body text-sm text-red-700">{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={handleTrack}
                disabled={loading || !email || !orderNumber}
                className="w-full btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg
                      className="w-4 h-4 animate-spin"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                    </svg>
                    Tracking...
                  </>
                ) : (
                  "Track Order"
                )}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Order Status */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="font-body font-bold text-lg text-ibd-dark mb-4">
                Order {humanOrderNumber(order)}
              </h2>
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(order.status)}`} />
                <span className="font-body font-bold text-sm uppercase tracking-wide">
                  {getStatusLabel(order)}
                </span>
              </div>

              {/* Pending bank-transfer verification notice */}
              {order.status === "PENDING" && order.paymentMethod === "BANK_TRANSFER" && (
                <div className="flex items-start gap-2.5 p-3.5 bg-orange-50 border border-orange-100 rounded-xl mb-3">
                  <svg
                    className="w-4 h-4 text-orange-600 shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <p className="font-body text-xs text-orange-800">
                    Your transfer receipt is being verified — usually within 24 hours. You&apos;ll
                    get an email as soon as your payment is confirmed.
                  </p>
                </div>
              )}

              {/* Rejected payment — recovery (Spec 039 — Feature 5) */}
              {order.status === "PAYMENT_REJECTED" && (
                <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl mb-3">
                  <div className="flex items-start gap-2.5 mb-3">
                    <svg
                      className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                      />
                    </svg>
                    <p className="font-body text-xs text-red-700">
                      {order.receiptUploadAllowed === false
                        ? "We could not confirm your payment. Please message or call us so we can check it with you."
                        : "Your payment receipt could not be verified. Please upload a new receipt and our team will verify it again."}
                    </p>
                  </div>
                  {order.receiptUploadAllowed === false ? (
                    <a
                      href={whatsAppUrl(
                        `Assalam o Alaikum! About the payment for my order ${humanOrderNumber(order)}.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full px-4 py-2.5 bg-ibd-navy text-white text-center font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
                    >
                      Message us on WhatsApp
                    </a>
                  ) : (
                    <button
                      onClick={() => setReUploadOpen(true)}
                      className="w-full px-4 py-2.5 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
                    >
                      Upload New Receipt
                    </button>
                  )}
                </div>
              )}

              {/* Spec 052 §2 — nothing is shown without a recorded shipment */}
              <ShipmentDetails shipment={order.shipment} className="mb-2" />
              {order.estimatedDelivery && (
                <p className="font-body text-sm text-gray-600">
                  Estimated Delivery:{" "}
                  <span className="font-bold text-ibd-dark">
                    {formatDate(order.estimatedDelivery)}
                  </span>
                </p>
              )}
              <p className="font-body text-sm text-gray-500 mt-2">
                Ordered on {formatDate(order.createdAt)}
              </p>
            </div>

            {/* Order Items */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-4">
                Order Items
              </h3>
              <div className="space-y-3">
                {groupOrderLines(order.items ?? []).map((entry) => {
                  if (entry.kind === "kit") {
                    return <OrderKitBlock key={entry.groupId} group={entry} audience="customer" />;
                  }
                  const item = entry.item;
                  return (
                    <div key={item.id} className="flex items-center gap-4">
                      <div className="relative w-16 h-16 rounded-lg bg-gray-50 overflow-hidden">
                        {item.product?.images?.[0]?.url && (
                          <Image
                            src={item.product.images[0].url}
                            alt={item.productName}
                            fill
                            className="object-cover"
                            sizes="64px"
                          />
                        )}
                      </div>
                      <div className="flex-1">
                        {orderItemProductHref(item) ? (
                          <Link
                            href={orderItemProductHref(item)!}
                            className="font-body font-bold text-sm text-ibd-dark hover:text-ibd-navy hover:underline"
                          >
                            {item.productName}
                          </Link>
                        ) : (
                          <p className="font-body font-bold text-sm text-ibd-dark">
                            {item.productName}
                          </p>
                        )}
                        {orderItemVariantLabel(item) && (
                          <p className="font-body text-xs text-ibd-navy mt-0.5">
                            {orderItemVariantLabel(item)}
                          </p>
                        )}
                        <p className="font-body text-xs text-gray-500">Qty: {item.quantity}</p>
                        <OrderLineDealNote item={item} />
                        <GiftWrapLine item={item} audience="customer" />
                      </div>
                      <span className="font-body font-bold text-sm text-ibd-navy">
                        {formatRs(Number(item.totalPrice))}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100">
                <OrderSummaryRowsView
                  rows={orderSummaryRows(order, order.items ?? [])}
                  skin="tracking"
                />
              </div>
            </div>

            {/* Shipping Address */}
            {order.shippingAddress && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-3">
                  Delivery Address
                </h3>
                <div className="font-body text-sm text-gray-700 space-y-1">
                  <p className="font-bold text-ibd-dark">{order.shippingAddress.fullName}</p>
                  <p>{order.shippingAddress.addressLine1}</p>
                  {order.shippingAddress.addressLine2 && (
                    <p>{order.shippingAddress.addressLine2}</p>
                  )}
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                    {order.shippingAddress.postalCode}
                  </p>
                  <p className="text-gray-500">Phone: {order.shippingAddress.phoneNumber}</p>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setOrder(null);
                setEmail("");
                setOrderNumber("");
              }}
              className="text-ibd-navy hover:underline font-body text-sm flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                />
              </svg>
              Track Another Order
            </button>
          </motion.div>
        )}

        {/* Receipt re-upload modal — re-tracks the order after success (Spec 039) */}
        {order && (
          <ReceiptReUploadModal
            orderId={order.id}
            guestEmail={email}
            open={reUploadOpen}
            onClose={() => setReUploadOpen(false)}
            onSuccess={() => {
              // Status returns to PENDING — re-track with the verified identity
              void handleTrack();
            }}
          />
        )}
      </div>
    </div>
  );
}
