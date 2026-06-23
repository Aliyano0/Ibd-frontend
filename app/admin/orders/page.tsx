"use client";

import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { getAllOrders, updateOrderStatus } from "@/app/actions/admin";
import type { Order, OrderStatus } from "@/types/api";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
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
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4">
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

      {/* Orders - Desktop Table View */}
      <div className="hidden md:block bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-ibd-navy border-t-transparent" />
            <p className="font-jaldi text-sm text-gray-500 mt-3">Loading orders...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {["Order ID", "Customer", "Items", "Total", "Status", "Date", "Actions"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3 font-jaldi font-bold text-sm text-ibd-dark">#{order.id.slice(0, 8)}</td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-jaldi font-bold text-sm text-ibd-dark">{order.user?.fullName}</p>
                          <p className="font-jaldi text-xs text-gray-400">{order.user?.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-jaldi text-sm text-gray-500">{order.items.length} items</td>
                      <td className="px-4 py-3 font-jaldi font-bold text-sm text-ibd-navy">Rs. {order.total}</td>
                      <td className="px-4 py-3">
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
                      </td>
                      <td className="px-4 py-3 font-jaldi text-sm text-gray-500">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="font-jaldi text-xs text-ibd-navy hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {orders.length === 0 && (
                <div className="py-12 text-center">
                  <p className="font-jaldi text-sm text-gray-400">No orders found.</p>
                </div>
              )}
            </div>
            <div className="px-4 py-3 border-t border-gray-100">
              <p className="font-jaldi text-xs text-gray-400">{orders.length} orders</p>
            </div>
          </>
        )}
      </div>

      {/* Orders - Mobile Card View */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-ibd-navy border-t-transparent" />
            <p className="font-jaldi text-sm text-gray-500 mt-3">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
            <p className="font-jaldi text-sm text-gray-400">No orders found.</p>
          </div>
        ) : (
          <>
            {orders.map((order) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl border border-gray-100 shadow-sm p-4"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-jaldi font-bold text-sm text-ibd-dark">#{order.id.slice(0, 8)}</p>
                    <p className="font-jaldi text-xs text-gray-400 mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`inline-block font-jaldi font-bold text-[0.65rem] px-2 py-0.5 rounded-full ${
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
                <div className="space-y-2 mb-3">
                  <div>
                    <p className="font-jaldi font-bold text-sm text-ibd-dark">{order.user?.fullName}</p>
                    <p className="font-jaldi text-xs text-gray-400">{order.user?.email}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 font-jaldi">
                    <span>{order.items.length} items</span>
                    <span className="font-jaldi font-bold text-sm text-ibd-navy">Rs. {order.total}</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedOrder(order)}
                  className="w-full bg-ibd-navy text-white font-jaldi font-bold text-xs px-4 py-2 rounded-lg hover:bg-ibd-dark transition-colors"
                >
                  View Details
                </button>
              </motion.div>
            ))}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="font-jaldi text-xs text-gray-400 text-center">{orders.length} orders</p>
            </div>
          </>
        )}
      </div>

      {/* Order View Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <OrderViewModal
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
            onStatusUpdate={async (newStatus) => {
              setUpdating(true);
              try {
                const response = await updateOrderStatus(selectedOrder.id, newStatus);
                if (response.success) {
                  // Update the order in the list
                  setOrders(orders.map(o =>
                    o.id === selectedOrder.id ? { ...o, status: newStatus } : o
                  ));
                  setSelectedOrder({ ...selectedOrder, status: newStatus });
                }
              } catch (error) {
                console.error('Failed to update order status:', error);
              } finally {
                setUpdating(false);
              }
            }}
            updating={updating}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Order View Modal Component
function OrderViewModal({
  order,
  onClose,
  onStatusUpdate,
  updating
}: {
  order: Order;
  onClose: () => void;
  onStatusUpdate: (status: OrderStatus) => Promise<void>;
  updating: boolean;
}) {
  const [selectedStatus, setSelectedStatus] = useState(order.status);
  const statuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

  const handleUpdateStatus = async () => {
    if (selectedStatus !== order.status) {
      await onStatusUpdate(selectedStatus);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 z-50"
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-none sm:rounded-2xl shadow-2xl max-w-2xl w-full h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-100 p-4 sm:p-6 flex items-center justify-between z-10">
            <div>
              <h2 className="font-jacquesShadow text-lg sm:text-xl text-ibd-dark uppercase tracking-wide">
                Order #{order.id.slice(0, 8)}
              </h2>
              <p className="font-jaldi text-xs text-gray-400 mt-1">
                {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
            {/* Customer Info */}
            <div>
              <h3 className="font-jaldi font-bold text-xs sm:text-sm uppercase tracking-widest text-gray-400 mb-2 sm:mb-3">
                Customer Information
              </h3>
              <div className="bg-gray-50 rounded-xl p-3 sm:p-4 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="font-jaldi text-xs sm:text-sm text-gray-500">Name:</span>
                  <span className="font-jaldi font-bold text-xs sm:text-sm text-ibd-dark text-right">{order.user?.fullName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-jaldi text-xs sm:text-sm text-gray-500">Email:</span>
                  <span className="font-jaldi text-xs sm:text-sm text-ibd-dark text-right break-all">{order.user?.email}</span>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            {order.shippingAddress && (
              <div>
                <h3 className="font-jaldi font-bold text-xs sm:text-sm uppercase tracking-widest text-gray-400 mb-2 sm:mb-3">
                  Shipping Address
                </h3>
                <div className="bg-gray-50 rounded-xl p-3 sm:p-4">
                  <p className="font-jaldi text-xs sm:text-sm text-ibd-dark">
                    {order.shippingAddress.addressLine1}, {order.shippingAddress.city}
                    {order.shippingAddress.state && `, ${order.shippingAddress.state}`}
                    {order.shippingAddress.postalCode && ` - ${order.shippingAddress.postalCode}`}
                  </p>
                  {order.shippingAddress.phone && (
                    <p className="font-jaldi text-xs sm:text-sm text-gray-500 mt-2">
                      Phone: {order.shippingAddress.phone}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Order Items */}
            <div>
              <h3 className="font-jaldi font-bold text-xs sm:text-sm uppercase tracking-widest text-gray-400 mb-2 sm:mb-3">
                Order Items
              </h3>
              <div className="space-y-2 sm:space-y-3">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 sm:gap-4 bg-gray-50 rounded-xl p-3 sm:p-4"
                  >
                    <div className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-gray-200 shrink-0">
                      {item.product?.images?.[0]?.url && (
                        <img
                          src={item.product.images[0].url}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-jaldi font-bold text-xs sm:text-sm text-ibd-dark truncate">
                        {item.product?.name || 'Product'}
                      </p>
                      <p className="font-jaldi text-xs text-gray-500">
                        Qty: {item.quantity} × Rs. {item.price}
                      </p>
                    </div>
                    <p className="font-jaldi font-bold text-xs sm:text-sm text-ibd-navy shrink-0">
                      Rs. {item.quantity * item.price}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Status */}
            <div>
              <h3 className="font-jaldi font-bold text-xs sm:text-sm uppercase tracking-widest text-gray-400 mb-2 sm:mb-3">
                Order Status
              </h3>
              <div className="bg-gray-50 rounded-xl p-3 sm:p-4">
                <div className="flex flex-wrap gap-2 mb-3 sm:mb-4">
                  {statuses.map((status) => (
                    <button
                      key={status}
                      onClick={() => setSelectedStatus(status)}
                      disabled={updating}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-jaldi font-bold text-[0.65rem] sm:text-xs transition-all disabled:opacity-50 ${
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
                    className="w-full bg-ibd-navy text-white font-jaldi font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50"
                  >
                    {updating ? "Updating..." : "Update Status"}
                  </button>
                )}
              </div>
            </div>

            {/* Order Total */}
            <div className="border-t border-gray-200 pt-3 sm:pt-4">
              <div className="flex justify-between items-center">
                <span className="font-jaldi font-bold text-xs sm:text-sm text-gray-500">Total Amount:</span>
                <span className="font-jacquesShadow text-xl sm:text-2xl text-ibd-navy">
                  Rs. {order.total}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
