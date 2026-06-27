"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { useUserStore, type InventoryProduct, type UserProfile } from "@/store/userStore";
import { useCartStore } from "@/store/useCartStore";
import { AddToCartButton, WishListButton } from "@/components/Buttons";
import { useLogout } from "@/hooks/useLogout";
import { getOrders } from "@/app/actions/orders";
import type { Order } from "@/types/api";

// ── Tab type ───────────────────────────────────────────────────
type Tab = "profile" | "orders" | "wishlist" | "settings";

const USER_TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "profile",  label: "Profile",   icon: "M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" },
  { id: "orders",   label: "Orders",    icon: "M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" },
  { id: "wishlist", label: "Wishlist",  icon: "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" },
  { id: "settings", label: "Settings",  icon: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z M15 12a3 3 0 11-6 0 3 3 0 016 0z" },
];

const STATUS_STYLES: Record<string, string> = {
  Delivered:  "bg-green-50 text-green-700 border-green-200",
  Shipped:    "bg-blue-50 text-blue-700 border-blue-200",
  Processing: "bg-amber-50 text-amber-700 border-amber-200",
  Cancelled:  "bg-red-50 text-red-700 border-red-200",
};

// Human-readable labels for display
const STATUS_LABELS: Record<string, string> = {
  PENDING:    "Pending",
  CONFIRMED:  "Confirmed",
  PROCESSING: "Processing",
  SHIPPED:    "Shipped",
  DELIVERED:  "Delivered",
  CANCELLED:  "Cancelled",
  REFUNDED:   "Refunded",
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28, ease: "easeOut" as const } },
};

// ── Shared input style ─────────────────────────────────────────
const inputCls = "w-full px-4 py-2.5 border border-gray-200 rounded-xl font-jaldi text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all bg-white";
const labelCls = "block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5";

// ─────────────────────────────────────────────────────────────
export default function ProfileClient() {
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const { profile, inventory } = useUserStore();
  const { wishlist } = useCartStore();

  // Fetch user orders from API
  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await getOrders();
        if (response.success && response.data) {
          setOrders(response.data.orders);
        }
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      } finally {
        setOrdersLoading(false);
      }
    }
    fetchOrders();
  }, []);

  // Show loading state if profile is not loaded yet
  if (!profile) {
    return (
      <div className="min-h-screen bg-ibd-cream flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-ibd-navy border-t-transparent" />
          <p className="font-jaldi text-sm text-gray-500 mt-3">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* ── Banner ── */}
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <nav className="flex items-center gap-2 font-jaldi text-xs text-white/60 mb-4">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-white">Profile</span>
          </nav>
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-full overflow-hidden ring-2 ring-white/30 shrink-0">
              <Image src={profile.avatar} alt={profile.name? profile.name: "User Profile Picture."} fill className="object-cover" sizes="56px" />
            </div>
            <div>
              <h1 className="font-jacquesShadow text-white text-2xl tracking-widest uppercase">{profile.name}</h1>
              <p className="font-jaldi text-white/60 text-sm">{profile.email}</p>
            </div>
            {profile.isAdmin && (
              <span className="ml-auto font-jaldi font-bold text-[0.65rem] uppercase tracking-widest bg-amber-400 text-amber-900 px-3 py-1 rounded-full">
                Admin
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-300 mx-auto px-6 py-8">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar tabs ── */}
          <aside className="w-full lg:w-56 shrink-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {USER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-5 py-3.5 font-jaldi text-sm font-bold transition-all duration-200 border-b border-gray-50 last:border-0 ${
                    activeTab === tab.id
                      ? "bg-ibd-navy text-white"
                      : "text-gray-600 hover:bg-ibd-cream hover:text-ibd-dark"
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
                  </svg>
                  {tab.label}
                  {tab.id === "wishlist" && wishlist.length > 0 && (
                    <span className={`ml-auto text-[0.65rem] font-bold px-2 py-0.5 rounded-full ${activeTab === "wishlist" ? "bg-white/20 text-white" : "bg-ibd-navy/10 text-ibd-navy"}`}>
                      {wishlist.length}
                    </span>
                  )}
                  {tab.id === "orders" && orders.length > 0 && (
                    <span className={`ml-auto text-[0.65rem] font-bold px-2 py-0.5 rounded-full ${activeTab === "orders" ? "bg-white/20 text-white" : "bg-ibd-navy/10 text-ibd-navy"}`}>
                      {orders.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </aside>

          {/* ── Main content ── */}
          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={activeTab} variants={fadeUp} initial="hidden" animate="visible" exit="hidden">
                {activeTab === "profile"  && <ProfileTab profile={profile} orders={orders} />}
                {activeTab === "orders"   && <OrdersTab orders={orders} ordersLoading={ordersLoading} />}
                {activeTab === "wishlist" && <WishlistTab />}
                {activeTab === "settings" && <SettingsTab profile={profile} />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}

// ─── Profile Tab ──────────────────────────────────────────────
function ProfileTab({ profile, orders }: { profile: UserProfile; orders: Order[] }) {
  const { items, wishlist } = useCartStore();

  const stats = [
    { label: "Total Orders",     value: orders.length },
    { label: "Items in Cart",    value: items.reduce((s, i) => s + i.quantity, 0) },
    { label: "Wishlist Items",   value: wishlist.length },
    { label: "Delivered Orders", value: orders.filter((o) => o.status === "DELIVERED").length },
  ];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center">
            <p className="font-jacquesShadow text-ibd-navy text-3xl">{s.value}</p>
            <p className="font-jaldi text-xs text-gray-500 uppercase tracking-widest mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Profile card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="relative w-16 h-16 rounded-full overflow-hidden ring-4 ring-ibd-navy/10">
            <Image src={profile.avatar} alt={profile.name ? profile.name: "User Profile Picture."}  fill className="object-cover" sizes="64px" />
          </div>
          <div>
            <h2 className="font-jaldi font-bold text-lg text-ibd-dark">{profile.name}</h2>
            <p className="font-jaldi text-sm text-gray-500">{profile.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: "Phone",   value: profile.phone },
            { label: "City",    value: profile.city },
            { label: "Address", value: profile.address },
          ].map(({ label, value }) => (
            <div key={label} className={label === "Address" ? "sm:col-span-2" : ""}>
              <p className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400 mb-0.5">{label}</p>
              <p className="font-jaldi text-sm text-ibd-dark">{value || "—"}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent orders preview */}
      {orders.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4">Recent Orders</h3>
          <div className="space-y-3">
            {orders.slice(0, 2).map((order) => (
              <div key={order.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="font-jaldi font-bold text-sm text-ibd-dark">{order.orderNumber}</p>
                  <p className="font-jaldi text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString()} · Rs. {order.total}</p>
                </div>
                <span className={`font-jaldi font-bold text-xs px-2.5 py-1 rounded-full border ${STATUS_STYLES[STATUS_LABELS[order.status]] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                  {STATUS_LABELS[order.status]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Orders Tab ───────────────────────────────────────────────
function OrdersTab({ orders, ordersLoading }: { orders: Order[]; ordersLoading: boolean }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (ordersLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
            <div className="h-3 bg-gray-100 rounded w-24 mb-4" />
            <div className="space-y-2">
              <div className="h-3 bg-gray-100 rounded w-full" />
              <div className="h-3 bg-gray-100 rounded w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
        <p className="text-4xl mb-3">📦</p>
        <h3 className="font-jacquesShadow text-xl text-ibd-dark uppercase tracking-wide mb-2">No orders yet</h3>
        <p className="font-jaldi text-sm text-gray-500 mb-6">Start shopping to see your orders here.</p>
        <Link href="/products" className="btn-primary">Browse Products</Link>
      </div>
    );
  }
 
  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div key={order.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Order header */}
          <div className="p-5">
            <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
              <div>
                <p className="font-jaldi font-bold text-base text-ibd-dark">{order.orderNumber}</p>
                <p className="font-jaldi text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-jaldi font-bold text-xs px-3 py-1 rounded-full border ${STATUS_STYLES[STATUS_LABELS[order.status]] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                  {STATUS_LABELS[order.status] ?? order.status}
                </span>
                {/* Only show Track button for trackable statuses */}
                {order.status !== "REFUNDED" && (
                  <button
                    onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                    className="flex items-center gap-1.5 font-jaldi text-xs text-ibd-navy hover:text-ibd-dark transition-colors"
                  >
                    {expandedId === order.id ? "Hide" : "Track Order"}
                    <svg
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${expandedId === order.id ? "rotate-180" : ""}`}
                      fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
 
            <div className="space-y-2 border-t border-gray-50 pt-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="font-jaldi text-sm text-gray-600">{item.productName} × {item.quantity}</span>
                  <span className="font-jaldi text-sm font-bold text-ibd-dark">Rs. {item.totalPrice}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              <span className="font-jaldi font-bold text-sm text-gray-500">Total</span>
              <span className="font-jaldi font-bold text-base text-ibd-navy">Rs. {order.total}</span>
            </div>
          </div>
 
          {/* Tracking timeline */}
          <AnimatePresence initial={false}>
            {expandedId === order.id && (
              <motion.div
                key="tracking"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: "easeInOut" as const }}
                className="overflow-hidden"
              >
                <OrderTracking order={order} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
 
// ── Order Tracking Timeline ────────────────────────────────────
type TrackingStage = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED";
 
const TRACKING_STAGES: TrackingStage[] = [
  "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED",
];
 
const STAGE_LABELS: Record<TrackingStage, string> = {
  PENDING:    "Order Placed",
  CONFIRMED:  "Order Confirmed",
  PROCESSING: "Being Prepared",
  SHIPPED:    "Out for Delivery",
  DELIVERED:  "Delivered",
};
 
const STAGE_ICONS: Record<TrackingStage, string> = {
  PENDING:    "M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z",
  CONFIRMED:  "M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z",
  PROCESSING: "M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
  SHIPPED:    "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
  DELIVERED:  "M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25",
};
 
// Maps each OrderStatus to which stage index is active (0-based)
const STATUS_TO_STAGE_INDEX: Record<string, number> = {
  PENDING:    0,
  CONFIRMED:  1,
  PROCESSING: 2,
  SHIPPED:    3,
  DELIVERED:  4,
};
 
function OrderTracking({ order }: { order: Order }) {
  const activeIndex = STATUS_TO_STAGE_INDEX[order.status] ?? -1;
 
  // Cancelled state
  if (order.status === "CANCELLED") {
    return (
      <div className="px-6 pb-6 pt-2 border-t border-gray-100">
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-xl">
          <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <div>
            <p className="font-jaldi font-bold text-sm text-red-700">Order Cancelled</p>
            <p className="font-jaldi text-xs text-red-500 mt-0.5">This order was cancelled. Any payment will be refunded within 5–7 business days.</p>
          </div>
        </div>
      </div>
    );
  }
 
  // Refunded state (shouldn't reach here but safety net)
  if (order.status === "REFUNDED") {
    return (
      <div className="px-6 pb-6 pt-2 border-t border-gray-100">
        <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-100 rounded-xl">
          <svg className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
          </svg>
          <div>
            <p className="font-jaldi font-bold text-sm text-orange-700">Order Refunded</p>
            <p className="font-jaldi text-xs text-orange-600 mt-0.5">Your refund has been processed. Please allow 5–7 business days to reflect in your account.</p>
          </div>
        </div>
      </div>
    );
  }
 
  return (
    <div className="px-6 pb-6 pt-3 border-t border-gray-100 bg-ibd-cream/40">
      <p className="font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400 mb-5">Order Tracking</p>
 
      {/* Estimated delivery banner */}
      {order.status !== "DELIVERED" && (
        <div className="mb-5 p-3.5 bg-white border border-gray-100 rounded-xl flex items-center gap-3">
          <svg className="w-5 h-5 text-ibd-navy shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 9v7.5" />
          </svg>
          <div>
            <p className="font-jaldi text-xs text-gray-400">Estimated Delivery</p>
            <p className="font-jaldi font-bold text-sm text-ibd-dark">
              {order.status === "PENDING" || order.status === "CONFIRMED"
                ? "Within 7 business days"
                : order.status === "PROCESSING"
                ? "Within 5 business days"
                : "Within 2–3 business days"}
            </p>
          </div>
        </div>
      )}
 
      {/* Timeline */}
      <div className="relative">
        {TRACKING_STAGES.map((stage, i) => {
          const isDone   = i < activeIndex;
          const isActive = i === activeIndex;
          const isFuture = i > activeIndex;
          const isLast   = i === TRACKING_STAGES.length - 1;
 
          return (
            <div key={stage} className="relative flex gap-4">
              {/* Connector line */}
              {!isLast && (
                <div className="absolute left-4.25 top-9 bottom-0 w-0.5 bg-gray-100 z-0">
                  {(isDone || isActive) && !isLast && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: "100%" }}
                      transition={{ duration: 0.4, delay: i * 0.08, ease: "easeOut" as const }}
                      className="absolute inset-0 bg-ibd-navy rounded-full"
                    />
                  )}
                </div>
              )}
 
              {/* Stage icon */}
              <div className="relative z-10 shrink-0">
                <motion.div
                  animate={isActive ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    isActive  ? "bg-ibd-navy border-ibd-navy shadow-lg shadow-ibd-navy/25" :
                    isDone    ? "bg-ibd-navy border-ibd-navy" :
                                "bg-white border-gray-200"
                  }`}
                >
                  {isDone ? (
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  ) : (
                    <svg className={`w-4 h-4 ${isActive ? "text-white" : "text-gray-300"}`} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d={STAGE_ICONS[stage]} />
                    </svg>
                  )}
                </motion.div>
              </div>
 
              {/* Stage text */}
              <div className={`pb-6 flex-1 min-w-0 ${isLast ? "pb-0" : ""}`}>
                <div className="flex items-center gap-2 mt-1.5">
                  <p className={`font-jaldi font-bold text-sm leading-none ${
                    isActive ? "text-ibd-navy" :
                    isDone   ? "text-ibd-dark" :
                               "text-gray-300"
                  }`}>
                    {STAGE_LABELS[stage]}
                  </p>
                  {isActive && (
                    <span className="font-jaldi font-bold text-[0.6rem] uppercase tracking-widest text-white bg-ibd-navy px-2 py-0.5 rounded-full leading-none">
                      Current
                    </span>
                  )}
                </div>
                <p className={`font-jaldi text-xs mt-1 ${isDone ? "text-gray-400" : isFuture ? "text-gray-200" : "text-gray-400"}`}>
                  {isDone   ? new Date(order.createdAt).toLocaleDateString() :
                   isActive ? "In progress" :
                              "Pending"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Wishlist Tab ─────────────────────────────────────────────
function WishlistTab() {
  const { wishlist, addItem } = useCartStore();

  if (wishlist.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
        <p className="text-4xl mb-3">🤍</p>
        <h3 className="font-jacquesShadow text-xl text-ibd-dark uppercase tracking-wide mb-2">Your wishlist is empty</h3>
        <p className="font-jaldi text-sm text-gray-500 mb-6">Save items you love to find them later.</p>
        <Link href="/products" className="btn-primary">Explore Products</Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      <AnimatePresence>
        {wishlist.map((item) => (
          <motion.div
            key={item.id}
            layout
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group"
          >
            <Link href={`/product/${item.id}`} className="relative aspect-4/3 block overflow-hidden bg-gray-50">
              <Image src={item.images?.[0]?.url || '/placeholder-product.jpg'} alt={item.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" sizes="(max-width: 640px) 100vw, 50vw" />
            </Link>
            <div className="p-4 space-y-3">
              <div>
                <p className="font-jaldi text-[0.65rem] text-ibd-navy uppercase tracking-widest">{item.category.name}</p>
                <Link href={`/product/${item.id}`}>
                  <h3 className="font-jaldi font-bold text-sm text-ibd-dark hover:text-ibd-navy transition-colors">{item.name}</h3>
                </Link>
                <p className="font-jaldi font-bold text-ibd-navy text-sm mt-0.5">Rs. {item.price}</p>
              </div>
              <div className="flex gap-2">
                <AddToCartButton  product={item} type="profileWishlist" />
                <WishListButton  product={item} type="profileWishlist" />
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────
function SettingsTab({ profile }: { profile: UserProfile }) {
  const { updateProfile } = useUserStore();
  const logout = useLogout();
  const [saved, setSaved] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [form, setForm] = useState(profile);

  // Update form when profile changes
  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handleSave = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateProfile(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  return (
    <div className="space-y-6">
      {/* Personal info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">Personal Information</h3>
        <form onSubmit={handleSave} className="space-y-4">
          {/* Avatar */}
          <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
            <div className="relative w-16 h-16 rounded-full overflow-hidden ring-4 ring-ibd-navy/10 shrink-0">
              <Image src={form.avatar || profile.avatar} alt="Avatar" fill className="object-cover" sizes="64px" />
            </div>
            <div className="flex-1">
              <label className={labelCls}>Avatar URL</label>
              <input
                type="url"
                value={form.avatar}
                onChange={(e) => { setForm({ ...form, avatar: e.target.value }); setAvatarError(""); }}
                placeholder="https://..."
                className={inputCls}
              />
              {avatarError && <p className="font-jaldi text-xs text-red-500 mt-1">{avatarError}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Your name" />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} placeholder="you@example.com" />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} placeholder="+92 300 000 0000" />
            </div>
            <div>
              <label className={labelCls}>City</label>
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} placeholder="Karachi" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Address</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} placeholder="Street address" />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="btn-primary">Save Changes</button>
            <AnimatePresence>
              {saved && (
                <motion.span
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="font-jaldi text-sm text-green-600 flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  Saved!
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </form>
      </div>

      {/* Change password */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">Change Password</h3>
        <div className="space-y-4 max-w-sm">
          <div>
            <label className={labelCls}>Current Password</label>
            <input type="password" className={inputCls} placeholder="••••••••" />
          </div>
          <div>
            <label className={labelCls}>New Password</label>
            <input type="password" className={inputCls} placeholder="••••••••" />
          </div>
          <div>
            <label className={labelCls}>Confirm New Password</label>
            <input type="password" className={inputCls} placeholder="••••••••" />
          </div>
          <button className="btn-primary">Update Password</button>
        </div>
      </div>

      {/* Logout */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-2">Sign Out</h3>
        <p className="font-jaldi text-sm text-gray-500 mb-4">Sign out of your account. You can sign back in anytime.</p>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="font-jaldi font-bold text-sm text-ibd-navy border-2 border-ibd-navy px-5 py-2.5 rounded-xl hover:bg-ibd-navy hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {loggingOut ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
              Signing Out...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
              Sign Out
            </>
          )}
        </button>
      </div>

      {/* Danger zone */}
      <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6">
        <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-red-600 mb-2">Danger Zone</h3>
        <p className="font-jaldi text-sm text-gray-500 mb-4">Permanently delete your account and all associated data. This action cannot be undone.</p>
        <button className="font-jaldi font-bold text-sm text-red-600 border-2 border-red-200 px-5 py-2.5 rounded-xl hover:bg-red-50 transition-colors">
          Delete Account
        </button>
      </div>
    </div>
  );
}
