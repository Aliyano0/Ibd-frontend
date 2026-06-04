"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Order, useUserStore, type InventoryProduct } from "@/store/userStore";
import { useCartStore } from "@/store/useCartStore";
import { PRODUCTS, CATEGORIES } from "@/lib/products";

// ── Tab type ───────────────────────────────────────────────────
type Tab = "profile" | "orders" | "wishlist" | "settings" | "admin";

const USER_TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "profile",  label: "Profile",   icon: "M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" },
  { id: "orders",   label: "Orders",    icon: "M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" },
  { id: "wishlist", label: "Wishlist",  icon: "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" },
  { id: "settings", label: "Settings",  icon: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z M15 12a3 3 0 11-6 0 3 3 0 016 0z" },
];

const ADMIN_TAB: { id: Tab; label: string; icon: string } = {
  id: "admin", label: "Admin", icon: "M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
};

const STATUS_STYLES: Record<string, string> = {
  Delivered:  "bg-green-50 text-green-700 border-green-200",
  Shipped:    "bg-blue-50 text-blue-700 border-blue-200",
  Processing: "bg-amber-50 text-amber-700 border-amber-200",
  Cancelled:  "bg-red-50 text-red-700 border-red-200",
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
  const { profile, orders, inventory } = useUserStore();
  const { wishlist } = useCartStore();
  

  const tabs = profile.isAdmin
    ? [...USER_TABS, ADMIN_TAB]
    : USER_TABS;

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
              <Image src={profile.avatar} alt={profile.name} fill className="object-cover" sizes="56px" />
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
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-5 py-3.5 font-jaldi text-sm font-bold transition-all duration-200 border-b border-gray-50 last:border-0 ${
                    activeTab === tab.id
                      ? "bg-ibd-navy text-white"
                      : "text-gray-600 hover:bg-ibd-cream hover:text-ibd-dark"
                  } ${tab.id === "admin" ? "border-t border-gray-100" : ""}`}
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
                {activeTab === "profile"  && <ProfileTab />}
                {activeTab === "orders"   && <OrdersTab />}
                {activeTab === "wishlist" && <WishlistTab />}
                {activeTab === "settings" && <SettingsTab />}
                {activeTab === "admin"    && <AdminTab />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}

// ─── Profile Tab ──────────────────────────────────────────────
function ProfileTab() {
  const { profile, orders } = useUserStore();
  const { items, wishlist } = useCartStore();

  const stats = [
    { label: "Total Orders",     value: orders.length },
    { label: "Items in Cart",    value: items.reduce((s, i) => s + i.quantity, 0) },
    { label: "Wishlist Items",   value: wishlist.length },
    { label: "Delivered Orders", value: orders.filter((o) => o.status === "Delivered").length },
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
            <Image src={profile.avatar} alt={profile.name} fill className="object-cover" sizes="64px" />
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
                  <p className="font-jaldi font-bold text-sm text-ibd-dark">{order.id}</p>
                  <p className="font-jaldi text-xs text-gray-400">{order.date} · {order.total}</p>
                </div>
                <span className={`font-jaldi font-bold text-xs px-2.5 py-1 rounded-full border ${STATUS_STYLES[order.status]}`}>
                  {order.status}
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
function OrdersTab() {
  const { orders } = useUserStore();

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
        <div key={order.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
            <div>
              <p className="font-jaldi font-bold text-base text-ibd-dark">{order.id}</p>
              <p className="font-jaldi text-xs text-gray-400">{order.date}</p>
            </div>
            <span className={`font-jaldi font-bold text-xs px-3 py-1 rounded-full border ${STATUS_STYLES[order.status]}`}>
              {order.status}
            </span>
          </div>
          <div className="space-y-2 border-t border-gray-50 pt-3">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="font-jaldi text-sm text-gray-600">{item.name} × {item.qty}</span>
                <span className="font-jaldi text-sm font-bold text-ibd-dark">{item.price}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
            <span className="font-jaldi font-bold text-sm text-gray-500">Total</span>
            <span className="font-jaldi font-bold text-base text-ibd-navy">{order.total}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Wishlist Tab ─────────────────────────────────────────────
function WishlistTab() {
  const { wishlist, removeFromWishlist, addItem } = useCartStore();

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
              <Image src={item.image} alt={item.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" sizes="(max-width: 640px) 100vw, 50vw" />
            </Link>
            <div className="p-4 space-y-3">
              <div>
                <p className="font-jaldi text-[0.65rem] text-ibd-navy uppercase tracking-widest">{item.category}</p>
                <Link href={`/product/${item.id}`}>
                  <h3 className="font-jaldi font-bold text-sm text-ibd-dark hover:text-ibd-navy transition-colors">{item.name}</h3>
                </Link>
                <p className="font-jaldi font-bold text-ibd-navy text-sm mt-0.5">{item.price}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    addItem({ id: item.id, name: item.name, price: item.price, priceValue: item.priceValue, image: item.image, category: item.category });
                  }}
                  className="flex-1 bg-ibd-navy text-white font-jaldi font-bold text-xs py-2 rounded-xl hover:bg-ibd-dark transition-colors"
                >
                  Add to Cart
                </button>
                <button
                  onClick={() => removeFromWishlist(item.id)}
                  className="w-9 h-9 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-200 transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────
function SettingsTab() {
  const { profile, updateProfile } = useUserStore();
  const [form, setForm] = useState({ ...profile });
  const [saved, setSaved] = useState(false);
  const [avatarError, setAvatarError] = useState("");

  const handleSave = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateProfile(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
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

// ─── Admin Tab ────────────────────────────────────────────────
type AdminSection = "overview" | "inventory" | "add" | "orders";

function AdminTab() {
  const [section, setSection] = useState<AdminSection>("overview");
  const { inventory, orders } = useUserStore();
  const allProducts = [...PRODUCTS, ...inventory];

  const adminSections: { id: AdminSection; label: string }[] = [
    { id: "overview",   label: "Overview" },
    { id: "inventory",  label: "Inventory" },
    { id: "add",        label: "Add Product" },
    { id: "orders",     label: "Orders" },
  ];

  return (
    <div className="space-y-5">
      {/* Admin sub-nav */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1 overflow-x-auto">
        {adminSections.map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            className={`px-4 py-2 rounded-xl font-jaldi font-bold text-sm whitespace-nowrap transition-all duration-200 ${
              section === s.id ? "bg-ibd-navy text-white" : "text-gray-500 hover:text-ibd-dark hover:bg-gray-50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={section} variants={fadeUp} initial="hidden" animate="visible" exit="hidden">
          {section === "overview"  && <AdminOverview allProducts={allProducts} orders={orders} inventory={inventory} />}
          {section === "inventory" && <AdminInventory allProducts={allProducts} />}
          {section === "add"       && <AddProductForm onAdded={() => setSection("inventory")} />}
          {section === "orders"    && <AdminOrders orders={orders} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ── Admin Overview ─────────────────────────────────────────────
function AdminOverview({ allProducts, orders, inventory }: { allProducts: InventoryProduct[]; orders: Order[]; inventory: InventoryProduct[] }) {
  const stats = [
    { label: "Total Products",  value: allProducts.length,                                  color: "text-ibd-navy" },
    { label: "In Stock",        value: allProducts.filter((p) => p.inStock).length,          color: "text-green-600" },
    { label: "Out of Stock",    value: allProducts.filter((p) => !p.inStock).length,         color: "text-red-500" },
    { label: "Total Orders",    value: orders.length,                                         color: "text-amber-600" },
    { label: "Custom Products", value: inventory.length,                                      color: "text-purple-600" },
    { label: "Categories",      value: CATEGORIES.filter((c) => c !== "All").length,          color: "text-ibd-navy" },
  ];

  const categoryBreakdown = CATEGORIES.filter((c) => c !== "All").map((cat) => ({
    cat,
    count: allProducts.filter((p) => p.category === cat).length,
  })).filter((c) => c.count > 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className={`font-jacquesShadow text-3xl ${s.color}`}>{s.value}</p>
            <p className="font-jaldi text-xs text-gray-400 uppercase tracking-widest mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Category breakdown */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4">Products by Category</h3>
        <div className="space-y-3">
          {categoryBreakdown.map(({ cat, count }) => {
            const pct = Math.round((count / allProducts.length) * 100);
            return (
              <div key={cat} className="flex items-center gap-3">
                <span className="font-jaldi text-sm text-gray-600 w-36 shrink-0">{cat}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" as const }}
                    className="h-full bg-ibd-navy rounded-full"
                  />
                </div>
                <span className="font-jaldi font-bold text-xs text-gray-500 w-6 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Admin Inventory ────────────────────────────────────────────
function AdminInventory({ allProducts }: { allProducts: InventoryProduct[] }) {
  const { deleteProduct, toggleStock } = useUserStore();
  const { inventory } = useUserStore();
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("All");

  const filtered = allProducts.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "All" || p.category === filterCat;
    return matchSearch && matchCat;
  });

  const isCustom = (id: number) => inventory.some((p) => p.id === id);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Filters */}
      <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all"
          />
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-xl font-jaldi text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy cursor-pointer"
        >
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {["Product", "Category", "Price", "Stock", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                      <Image src={product.image} alt={product.name} fill className="object-cover" sizes="40px" />
                    </div>
                    <div>
                      <p className="font-jaldi font-bold text-sm text-ibd-dark leading-tight">{product.name}</p>
                      {isCustom(product.id) && (
                        <span className="font-jaldi text-[0.6rem] text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded-full">Custom</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-jaldi text-sm text-gray-500">{product.category}</td>
                <td className="px-4 py-3 font-jaldi font-bold text-sm text-ibd-navy">{product.price}</td>
                <td className="px-4 py-3 font-jaldi text-sm text-gray-500">{product.stockCount}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => isCustom(product.id) ? toggleStock(product.id) : null}
                    disabled={!isCustom(product.id)}
                    className={`font-jaldi font-bold text-xs px-2.5 py-1 rounded-full border transition-all ${
                      product.inStock
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-red-50 text-red-600 border-red-200"
                    } ${isCustom(product.id) ? "cursor-pointer hover:opacity-80" : "cursor-default"}`}
                  >
                    {product.inStock ? "In Stock" : "Out of Stock"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link href={`/product/${product.id}`} className="font-jaldi text-xs text-ibd-navy hover:underline">View</Link>
                    {isCustom(product.id) && (
                      <button
                        onClick={() => deleteProduct(product.id)}
                        className="font-jaldi text-xs text-red-500 hover:underline"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center">
            <p className="font-jaldi text-sm text-gray-400">No products found.</p>
          </div>
        )}
      </div>
      <div className="px-4 py-3 border-t border-gray-100">
        <p className="font-jaldi text-xs text-gray-400">{filtered.length} of {allProducts.length} products</p>
      </div>
    </div>
  );
}

// ── Add Product Form ───────────────────────────────────────────
function AddProductForm({ onAdded }: { onAdded: () => void }) {
  const { addProduct, inventory } = useUserStore();
  const [form, setForm] = useState({
    name: "", category: "Stationery", price: "", priceValue: "",
    originalPrice: "", badge: "", description: "", image: "",
    sku: "", inStock: true, stockCount: "", tags: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim())        e.name = "Product name is required";
    if (!form.price.trim())       e.price = "Price is required";
    if (!form.priceValue.trim() || isNaN(Number(form.priceValue))) e.priceValue = "Valid price value required";
    if (!form.description.trim()) e.description = "Description is required";
    if (!form.sku.trim())         e.sku = "SKU is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    const newProduct: InventoryProduct = {
      id: Date.now(),
      name: form.name,
      category: form.category,
      price: form.price.startsWith("Rs.") ? form.price : `Rs. ${form.price}`,
      priceValue: Number(form.priceValue),
      originalPrice: form.originalPrice || undefined,
      badge: form.badge || undefined,
      description: form.description,
      image: form.image || "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&fit=crop",
      images: [form.image || "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&fit=crop"],
      sku: form.sku,
      inStock: form.inStock,
      stockCount: form.stockCount ? Number(form.stockCount) : undefined,
      rating: 0,
      reviewCount: 0,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      details: [],
      reviews: [],
    };

    addProduct(newProduct);
    setSuccess(true);
    setForm({ name: "", category: "Stationery", price: "", priceValue: "", originalPrice: "", badge: "", description: "", image: "", sku: "", inStock: true, stockCount: "", tags: "" });
    setTimeout(() => { setSuccess(false); onAdded(); }, 1500);
  };

  const field = (key: keyof typeof form, label: string, type = "text", placeholder = "") => (
    <div>
      <label className={labelCls}>{label}</label>
      <input
        type={type}
        value={form[key] as string}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        placeholder={placeholder}
        className={`${inputCls} ${errors[key] ? "border-red-300 ring-red-200" : ""}`}
      />
      {errors[key] && <p className="font-jaldi text-xs text-red-500 mt-1">{errors[key]}</p>}
    </div>
  );

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">Add New Product</h3>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {field("name",          "Product Name",    "text", "Classic Pencil Set")}
          <div>
            <label className={labelCls}>Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className={inputCls}
            >
              {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          {field("price",         "Display Price",   "text",   "Rs. 250")}
          {field("priceValue",    "Price Value",     "number", "250")}
          {field("originalPrice", "Original Price (optional)", "text", "Rs. 350")}
          {field("badge",         "Badge (optional)", "text",  "New / Sale / Best Seller")}
          {field("sku",           "SKU",             "text",   "IBD-ST-025")}
          {field("stockCount",    "Stock Count (optional)", "number", "50")}
          {field("image",         "Image URL (optional)", "url", "https://...")}
          {field("tags",          "Tags (comma separated)", "text", "pencils, writing, art")}
        </div>

        <div>
          <label className={labelCls}>Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            placeholder="Describe this product..."
            className={`${inputCls} resize-none ${errors.description ? "border-red-300" : ""}`}
          />
          {errors.description && <p className="font-jaldi text-xs text-red-500 mt-1">{errors.description}</p>}
        </div>

        <div className="flex items-center gap-3">
          <div
            onClick={() => setForm({ ...form, inStock: !form.inStock })}
            className={`w-11 h-6 rounded-full relative cursor-pointer transition-colors duration-200 ${form.inStock ? "bg-ibd-navy" : "bg-gray-200"}`}
          >
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${form.inStock ? "left-6" : "left-1"}`} />
          </div>
          <span className="font-jaldi text-sm text-gray-600">In Stock</span>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="submit" className="btn-primary">Add Product</button>
          <AnimatePresence>
            {success && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="font-jaldi text-sm text-green-600 flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                Product added!
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </form>
    </div>
  );
}

// ── Admin Orders ───────────────────────────────────────────────
function AdminOrders({ orders }: { orders: Order[] }) {
  const [filter, setFilter] = useState<string>("All");
  const statuses = ["All", "Processing", "Shipped", "Delivered", "Cancelled"];

  const filtered = filter === "All" ? orders : orders.filter((o: Order) => o.status === filter);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Status filter pills */}
      <div className="p-4 border-b border-gray-100 flex gap-2 overflow-x-auto">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full font-jaldi font-bold text-xs whitespace-nowrap transition-all ${
              filter === s ? "bg-ibd-navy text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            {s}
            {s !== "All" && (
              <span className="ml-1.5 opacity-70">
                {orders.filter((o: Order) => o.status === s).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {["Order ID", "Date", "Items", "Total", "Status"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-jaldi font-bold text-xs uppercase tracking-widest text-gray-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((order: Order) => (
              <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                <td className="px-4 py-3 font-jaldi font-bold text-sm text-ibd-dark">{order.id}</td>
                <td className="px-4 py-3 font-jaldi text-sm text-gray-500">{order.date}</td>
                <td className="px-4 py-3 font-jaldi text-sm text-gray-500">{order.items.length} item{order.items.length !== 1 ? "s" : ""}</td>
                <td className="px-4 py-3 font-jaldi font-bold text-sm text-ibd-navy">{order.total}</td>
                <td className="px-4 py-3">
                  <span className={`font-jaldi font-bold text-xs px-2.5 py-1 rounded-full border ${STATUS_STYLES[order.status]}`}>
                    {order.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center">
            <p className="font-jaldi text-sm text-gray-400">No orders with this status.</p>
          </div>
        )}
      </div>
    </div>
  );
}