"use client";

import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { getAllOrders, updateOrderStatus } from "@/app/actions/admin";
import type { Order, OrderStatus } from "@/types/api";

export const dynamic = 'force-dynamic';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"details" | "tracking">("details");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      setError("");
      try {
        const response = await getAllOrders(statusFilter === "all" ? undefined : statusFilter as any);
        if (response.success && response.data) {
          setOrders(response.data.orders);
        } else {
          setError(response.message || "Failed to load orders");
          setOrders([]);
        }
      } catch (error: any) {
        console.error('Failed to fetch orders:', error);
        setError(error.message || "An error occurred while loading orders");
        setOrders([]);
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, [statusFilter]);

  const statuses = ["all", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

  // Filter orders by search query (Order ID or Customer Name)
  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return orders;

    const query = searchQuery.toLowerCase();
    return orders.filter((order) => {
      const matchesId = order.id.toLowerCase().includes(query);
      const matchesName = order.user?.fullName?.toLowerCase().includes(query);
      const matchesEmail = order.user?.email?.toLowerCase().includes(query);
      return matchesId || matchesName || matchesEmail;
    });
  }, [orders, searchQuery]);

  // Memoize status counts to avoid recalculating on every render
  const statusCounts = useMemo(() => {
    return {
      PENDING: orders.filter((o) => o.status === "PENDING").length,
      CONFIRMED: orders.filter((o) => o.status === "CONFIRMED").length,
      PROCESSING: orders.filter((o) => o.status === "PROCESSING").length,
      SHIPPED: orders.filter((o) => o.status === "SHIPPED").length,
      DELIVERED: orders.filter((o) => o.status === "DELIVERED").length,
      CANCELLED: orders.filter((o) => o.status === "CANCELLED").length,
    };
  }, [orders]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <h1 className="font-jacquesShadow text-xl sm:text-2xl text-ibd-dark uppercase tracking-wide mb-1 sm:mb-2">
          Order Management
        </h1>
        <p className="font-jaldi text-xs sm:text-sm text-gray-500">
          View and manage customer orders
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4 space-y-3">
        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID, Customer Name, or Email..."
            className="w-full px-4 py-2.5 pl-10 font-jaldi text-sm rounded-xl border border-gray-200 focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 outline-none transition-all"
          />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              disabled={loading}
              className={`px-3 sm:px-4 py-2 rounded-xl font-jaldi font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                statusFilter === status
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {status.charAt(0) + status.slice(1).toLowerCase()}
              {status !== "all" && (
                <span className="ml-1.5 opacity-70">
                  ({statusCounts[status as keyof typeof statusCounts]})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <div>
              <p className="font-jaldi font-bold text-sm text-red-700">Error Loading Orders</p>
              <p className="font-jaldi text-xs sm:text-sm text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Orders List with Accordion */}
      {loading ? (
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-ibd-navy border-t-transparent" />
          <p className="font-jaldi text-sm text-gray-500 mt-3">Loading orders...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <p className="font-jaldi text-sm text-gray-400">
            {searchQuery ? "No orders found matching your search." : "No orders found."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Order Header */}
              <div className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  {/* Left: Order Info */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="font-jaldi font-bold text-base text-ibd-dark">
                        Order #{order.id.slice(0, 8)}
                      </h3>
                      <span className={`inline-block font-jaldi font-bold text-xs px-2.5 py-1 rounded-full ${
                        order.status === "DELIVERED"
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : order.status === "CANCELLED"
                          ? "bg-red-50 text-red-600 border border-red-200"
                          : order.status === "SHIPPED"
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {order.status}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-sm">
                      <div>
                        <span className="font-jaldi text-gray-500">Customer: </span>
                        <span className="font-jaldi font-bold text-ibd-dark">{order.user?.fullName}</span>
                      </div>
                      <div className="hidden sm:block text-gray-300">•</div>
                      <div>
                        <span className="font-jaldi text-gray-500">{order.items.length} items</span>
                      </div>
                      <div className="hidden sm:block text-gray-300">•</div>
                      <div>
                        <span className="font-jaldi text-gray-500">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Total + Action */}
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-jaldi text-xs text-gray-500">Total</p>
                      <p className="font-jacquesShadow text-xl text-ibd-navy">Rs. {order.total}</p>
                    </div>
                    <button
                      onClick={() => {
                        if (expandedId === order.id) {
                          setExpandedId(null);
                        } else {
                          setExpandedId(order.id);
                          setActiveTab("details");
                        }
                      }}
                      className="px-4 py-2 bg-ibd-navy text-white font-jaldi font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors"
                    >
                      {expandedId === order.id ? "Hide Details" : "View Details"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Order Details Accordion with Tabs */}
              <AnimatePresence initial={false}>
                {expandedId === order.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden border-t border-gray-100"
                  >
                    {/* Tabs */}
                    <div className="flex border-b border-gray-100 bg-gray-50/50">
                      <button
                        onClick={() => setActiveTab("details")}
                        className={`flex-1 px-6 py-3 font-jaldi font-bold text-sm transition-colors relative ${
                          activeTab === "details"
                            ? "text-ibd-navy bg-white"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Order Details
                        {activeTab === "details" && (
                          <motion.div
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-ibd-navy"
                          />
                        )}
                      </button>
                      <button
                        onClick={() => setActiveTab("tracking")}
                        className={`flex-1 px-6 py-3 font-jaldi font-bold text-sm transition-colors relative ${
                          activeTab === "tracking"
                            ? "text-ibd-navy bg-white"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Track Order
                        {activeTab === "tracking" && (
                          <motion.div
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-ibd-navy"
                          />
                        )}
                      </button>
                    </div>

                    {/* Tab Content */}
                    <AnimatePresence mode="wait">
                      {activeTab === "details" ? (
                        <AdminOrderDetailsTab
                          key="details"
                          order={order}
                          updating={updating}
                          onStatusUpdate={async (newStatus) => {
                            setUpdating(true);
                            try {
                              const response = await updateOrderStatus(order.id, newStatus);
                              if (response.success) {
                                setOrders(orders.map(o =>
                                  o.id === order.id ? { ...o, status: newStatus } : o
                                ));
                              }
                            } catch (error) {
                              console.error('Failed to update order status:', error);
                            } finally {
                              setUpdating(false);
                            }
                          }}
                        />
                      ) : (
                        <motion.div
                          key="tracking"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ duration: 0.2 }}
                          className="p-6 bg-white"
                        >
                          <p className="font-jaldi text-sm text-gray-500">
                            Order tracking information will be displayed here.
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}

          {/* Order Count */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
            <p className="font-jaldi text-xs text-gray-400 text-center">
              Showing {filteredOrders.length} of {orders.length} orders
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// Admin Order Details Tab Component
function AdminOrderDetailsTab({
  order,
  updating,
  onStatusUpdate,
}: {
  order: Order;
  updating: boolean;
  onStatusUpdate: (status: OrderStatus) => Promise<void>;
}) {
  const [copied, setCopied] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(order.status);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [note, setNote] = useState("");
  const statuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUpdateStatus = async () => {
    if (selectedStatus !== order.status) {
      await onStatusUpdate(selectedStatus);
    }
  };

  const handleAddNote = () => {
    // TODO: Implement note saving to backend
    console.log("Note added:", note);
    setNote("");
    setShowNoteInput(false);
    alert("Note saved successfully!");
  };

  const subtotal = order.items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="p-6 space-y-6 bg-white"
    >
      {/* Order ID with Copy Button */}
      <div className="flex items-center justify-between p-4 bg-ibd-cream/30 rounded-xl">
        <div>
          <p className="font-jaldi text-xs text-gray-500">Order ID</p>
          <p className="font-jaldi font-bold text-lg text-ibd-dark">{order.id}</p>
        </div>
        <button
          onClick={copyOrderId}
          className="px-4 py-2 bg-white border border-gray-200 rounded-lg font-jaldi text-sm text-ibd-navy hover:bg-gray-50 transition-colors"
        >
          {copied ? (
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy ID
            </span>
          )}
        </button>
      </div>

      {/* Customer Contact Information - Clickable */}
      <div>
        <h4 className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
          Customer Information
        </h4>
        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="font-jaldi text-sm text-gray-500">Name:</span>
            <span className="font-jaldi font-bold text-sm text-ibd-dark">
              {order.user?.fullName || "N/A"}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-jaldi text-sm text-gray-500">Email:</span>
            <a
              href={`mailto:${order.user?.email}`}
              className="font-jaldi text-sm text-ibd-navy hover:underline"
            >
              {order.user?.email || "N/A"}
            </a>
          </div>
          {order.shippingAddress?.phoneNumber && (
            <div className="flex justify-between items-center">
              <span className="font-jaldi text-sm text-gray-500">Phone:</span>
              <a
                href={`tel:${order.shippingAddress.phoneNumber}`}
                className="font-jaldi text-sm text-ibd-navy hover:underline"
              >
                {order.shippingAddress.phoneNumber}
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Order Timeline */}
      <div>
        <h4 className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
          Order Timeline
        </h4>
        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="font-jaldi text-sm text-gray-500">Order Placed:</span>
            <span className="font-jaldi font-bold text-sm text-ibd-dark">
              {new Date(order.createdAt).toLocaleString()}
            </span>
          </div>
          {order.deliveredAt && (
            <div className="flex justify-between items-center">
              <span className="font-jaldi text-sm text-gray-500">Delivered:</span>
              <span className="font-jaldi font-bold text-sm text-green-600">
                {new Date(order.deliveredAt).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Order Items with Images */}
      <div>
        <h4 className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
          Order Items
        </h4>
        <div className="space-y-3">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-start gap-4 p-3 bg-gray-50 rounded-xl">
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-200 shrink-0">
                {item.product?.images?.[0]?.url ? (
                  <Image
                    src={item.product.images[0].url}
                    alt={item.productName}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-200">
                    <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <Link
                  href={`/product/${item.productId}`}
                  className="font-jaldi font-bold text-sm text-ibd-dark hover:text-ibd-navy hover:underline"
                >
                  {item.productName}
                </Link>
                <p className="font-jaldi text-xs text-gray-500 mt-1">
                  Qty: {item.quantity} × Rs. {item.price}
                </p>
              </div>
              <p className="font-jaldi font-bold text-sm text-ibd-navy shrink-0">
                Rs. {item.totalPrice}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Price Breakdown */}
      <div className="border-t border-gray-200 pt-4">
        <div className="space-y-2">
          <div className="flex justify-between font-jaldi text-sm">
            <span className="text-gray-500">Subtotal:</span>
            <span className="text-ibd-dark">Rs. {subtotal}</span>
          </div>
          <div className="flex justify-between font-jaldi text-sm">
            <span className="text-gray-500">Shipping Fee:</span>
            <span className="text-green-600 font-bold">FREE</span>
          </div>
          <div className="flex justify-between font-jaldi text-base pt-2 border-t border-gray-200">
            <span className="font-bold text-gray-700">Total:</span>
            <span className="font-jacquesShadow text-xl text-ibd-navy">Rs. {order.total}</span>
          </div>
        </div>
      </div>

      {/* Shipping Address */}
      <div>
        <h4 className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
          Shipping Address
        </h4>
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="font-jaldi font-bold text-sm text-ibd-dark mb-1">
            {order.shippingAddress?.fullName}
          </p>
          <p className="font-jaldi text-sm text-gray-600">
            {order.shippingAddress?.addressLine1}
            {order.shippingAddress?.addressLine2 && `, ${order.shippingAddress.addressLine2}`}
          </p>
          <p className="font-jaldi text-sm text-gray-600">
            {order.shippingAddress?.city}
            {order.shippingAddress?.state && `, ${order.shippingAddress.state}`}
            {order.shippingAddress?.postalCode && ` - ${order.shippingAddress.postalCode}`}
          </p>
          <p className="font-jaldi text-sm text-gray-600">{order.shippingAddress?.country}</p>
        </div>
      </div>

      {/* Payment Method - COD */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="font-jaldi font-bold text-sm text-amber-900">Cash on Delivery (COD)</p>
            <p className="font-jaldi text-xs text-amber-700 mt-0.5">
              Payment will be collected upon delivery
            </p>
          </div>
        </div>
      </div>

      {/* Admin Actions */}
      <div className="space-y-4 pt-4 border-t border-gray-200">
        <h4 className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">
          Admin Actions
        </h4>

        {/* Update Status */}
        <div>
          <p className="font-jaldi text-sm text-gray-600 mb-2">Update Order Status:</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {statuses.map((status) => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                disabled={updating}
                className={`px-3 py-1.5 rounded-lg font-jaldi font-bold text-xs transition-all disabled:opacity-50 ${
                  selectedStatus === status
                    ? status === "DELIVERED"
                      ? "bg-green-500 text-white"
                      : status === "CANCELLED"
                      ? "bg-red-500 text-white"
                      : status === "SHIPPED"
                      ? "bg-blue-500 text-white"
                      : "bg-amber-500 text-white"
                    : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          {selectedStatus !== order.status && (
            <button
              onClick={handleUpdateStatus}
              disabled={updating}
              className="w-full bg-ibd-navy text-white font-jaldi font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50"
            >
              {updating ? "Updating..." : "Update Status"}
            </button>
          )}
        </div>

        {/* Add Note */}
        <div>
          {!showNoteInput ? (
            <button
              onClick={() => setShowNoteInput(true)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 rounded-xl font-jaldi font-bold text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Note
            </button>
          ) : (
            <div className="space-y-2">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Enter admin note about this order..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl font-jaldi text-sm focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 outline-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddNote}
                  disabled={!note.trim()}
                  className="flex-1 px-4 py-2 bg-ibd-navy text-white font-jaldi font-bold text-sm rounded-lg hover:bg-ibd-dark transition-colors disabled:opacity-50"
                >
                  Save Note
                </button>
                <button
                  onClick={() => {
                    setShowNoteInput(false);
                    setNote("");
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 font-jaldi font-bold text-sm rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mark as Paid (for COD) */}
        <button
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-green-50 border border-green-200 rounded-xl font-jaldi font-bold text-sm text-green-700 hover:bg-green-100 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Mark Payment Collected
        </button>
      </div>
    </motion.div>
  );
}
