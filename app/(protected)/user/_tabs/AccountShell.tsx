"use client";

import { reorderLine } from "@/lib/cartLines";
import { cardPrice } from "@/lib/variantOptions";
import { AdminCardListSkeleton, PageSkeleton, SkeletonCard } from "@/components/ui/skeleton";
import { useState, useEffect, useMemo, useCallback } from "react";
import { humanOrderNumber } from "@/lib/orderNumber";
import { orderItemProductHref, orderItemVariantLabel } from "@/lib/orderItem";
import { STANDARD_DELIVERY_DAYS } from "@/lib/business";
import { formatRs } from "@/lib/shipping";
import { groupOrderLines, orderSummaryRows } from "@/lib/orderPricing";
import {
  OrderKitBlock,
  OrderLineDealNote,
  OrderSummaryRowsView,
} from "@/components/order/OrderPricingParts";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useSession, signOut } from "next-auth/react";
import { useUserStore, type UserProfile } from "@/store/userStore";
import { useCartStore } from "@/store/useCartStore";
import { AddToCartButton, WishListButton } from "@/components/Buttons";
import { useLogout } from "@/hooks/useLogout";
import { getOrders } from "@/app/actions/orders";
import { getReceiptThumbnail } from "@/app/actions/payment";
import {
  getUserAddresses,
  updateUserProfile,
  getMyDraft,
  resumeMyDraft,
  discardMyDraft,
} from "@/app/actions/user";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { checkProfileForm, type ProfileFieldErrors } from "@/lib/profileForm";
import type { ActiveDraftSummary, Address } from "@/types/api";
import { toast } from "sonner";
import AddressesTab from "./AddressesTab";
import { ReceiptReUploadModal } from "../ReceiptReUploadModal";
import type { Order } from "@/types/api";
import GiftWrapLine from "@/components/order/GiftWrapLine";
import ShipmentDetails from "@/components/order/ShipmentDetails";

// ── Tab type ───────────────────────────────────────────────────
type Tab = "overview" | "orders" | "addresses" | "wishlist" | "settings";

/**
 * Each section has its own route so the URL always reflects what is on screen
 * (deep-linkable, refresh-safe, back/forward works). `/user/orders` is also the
 * target of the backend's pending/approved/rejected payment emails for
 * registered users (spec 023/039) — it must exist as a real route.
 */
const TAB_PATHS: Record<Tab, string> = {
  overview: "/user",
  orders: "/user/orders",
  addresses: "/user/addresses",
  wishlist: "/user/wishlist",
  settings: "/user/settings",
};

const USER_TABS: { id: Tab; label: string; icon: string }[] = [
  {
    id: "overview",
    label: "Overview",
    icon: "M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25",
  },
  {
    id: "addresses",
    label: "Addresses",
    icon: "M15 10.5a3 3 0 11-6 0 3 3 0 016 0z M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 008.9 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 8.9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c0 .66.31 1.28.83 1.66",
  },
  {
    id: "orders",
    label: "Orders",
    icon: "M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z",
  },
  {
    id: "wishlist",
    label: "Wishlist",
    icon: "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z",
  },
  {
    id: "settings",
    label: "Settings",
    icon: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
  },
];

/**
 * Status badge styles, keyed by display label (see STATUS_LABELS).
 *
 * Every pair clears WCAG AA 4.5:1 at 12px bold (spec 039 · TC-088). `Pending`
 * and `Confirmed` used to be missing, so both fell through to the grey fallback
 * and a confirmed order rendered grey instead of green. Colours mirror the
 * admin orders table so a status looks identical on both surfaces.
 */
const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Processing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Shipped: "bg-blue-50 text-blue-700 border-blue-200",
  Delivered: "bg-green-50 text-green-700 border-green-200",
  Cancelled: "bg-red-50 text-red-700 border-red-200",
  Refunded: "bg-orange-50 text-orange-700 border-orange-200",
};

// Human-readable labels for display
const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  PAYMENT_REJECTED: "Payment Rejected",
};

/**
 * Status badge for an order (Spec 039 — Feature 6).
 * Bank-transfer PENDING orders show the orange "Payment Verification Pending"
 * badge; rejected payments show the red "Payment Rejected" badge.
 */
const getStatusBadge = (order: Order): { label: string; cls: string } => {
  if (order.status === "PENDING" && order.paymentMethod === "BANK_TRANSFER") {
    return {
      label: "Payment Verification Pending",
      cls: "bg-orange-50 text-orange-700 border-orange-200",
    };
  }
  if (order.status === "PAYMENT_REJECTED") {
    return {
      label: "Payment Rejected",
      cls: "bg-red-50 text-red-700 border-red-200",
    };
  }
  const label = STATUS_LABELS[order.status] ?? order.status;
  return { label, cls: STATUS_STYLES[label] || "bg-gray-50 text-gray-700 border-gray-200" };
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28, ease: "easeOut" as const } },
};

// ── Shared input style ─────────────────────────────────────────
const inputCls =
  "w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all bg-white";
// Read-only variant: same metrics as inputCls so the row still lines up, but muted
// and clearly non-interactive. Kept separate rather than overriding inputCls so the
// background/text colour can't lose a Tailwind class-precedence fight.
const readOnlyCls =
  "w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm text-gray-500 bg-gray-100 cursor-not-allowed focus:outline-none";
const labelCls = "block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5";

// ─────────────────────────────────────────────────────────────
export default function ProfileClient() {
  const pathname = usePathname();

  // The URL is the single source of truth for which section is shown, so
  // refreshing or following a deep link (e.g. a payment email → /user/orders)
  // lands on the right section instead of always resetting to the profile tab.
  const activeTab: Tab = useMemo(() => {
    // Order matters: /user/addresses must be tested before /user, since it also
    // starts with the Overview path.
    if (pathname?.startsWith(TAB_PATHS.orders)) return "orders";
    if (pathname?.startsWith(TAB_PATHS.addresses)) return "addresses";
    if (pathname?.startsWith(TAB_PATHS.wishlist)) return "wishlist";
    if (pathname?.startsWith(TAB_PATHS.settings)) return "settings";
    return "overview";
  }, [pathname]);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  // Bumped by the Orders tab after a receipt re-upload to refetch statuses
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);
  const { profile } = useUserStore();
  const { wishlist, items: cartItems } = useCartStore();
  const router = useRouter();

  // ── Draft checkout (Spec 040) ──────────────────────────────────
  // Fetched once for the whole shell: the sidebar pill needs it on every tab and
  // the Overview card reuses the same state instead of double-fetching.
  const [draft, setDraft] = useState<ActiveDraftSummary | null>(null);
  const [draftLoading, setDraftLoading] = useState(true);
  const [draftBusy, setDraftBusy] = useState(false);

  const refreshDraft = useCallback(async () => {
    try {
      const response = await getMyDraft();
      setDraft(response.success ? (response.data ?? null) : null);
    } catch {
      setDraft(null);
    } finally {
      setDraftLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    void refreshDraft();
  }, [refreshDraft]);

  // ── Delivery address (Spec 040 §3/§5/§6) ──
  // Fetched once for the whole shell: the Overview profile card and the Settings
  // "Delivery Address" card both show the default entry without double-fetching.
  // The profile API has no address/city fields, so the address book is the source.
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getUserAddresses()
      .then((response) => {
        if (!cancelled && response.success && response.data) {
          setSavedAddresses(response.data);
        }
      })
      .catch(() => {
        /* addresses are optional — cards just fall back to their empty states */
      })
      .finally(() => {
        if (!cancelled) setAddressesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Checkout preselects the default entry; fall back to the first saved one.
  const defaultAddress = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  // Resume mints a fresh token (invalidating the emailed link) and hands the
  // checkout the rebuild. The cart is replaced by the draft snapshot, so confirm
  // first when the customer already has items in it.
  const [confirmResume, setConfirmResume] = useState(false);

  const performResume = useCallback(async () => {
    setDraftBusy(true);
    try {
      const response = await resumeMyDraft();
      if (response.success && response.data) {
        router.push(`/checkout?resume=${encodeURIComponent(response.data.resumeToken)}`);
        return;
      }
      toast.error(response.message || "Could not resume your checkout");
    } catch {
      toast.error("Could not resume your checkout");
    } finally {
      setDraftBusy(false);
    }
  }, [router]);

  const handleResumeDraft = useCallback(() => {
    if (draftBusy) return;
    if (cartItems.length > 0) {
      setConfirmResume(true);
      return;
    }
    void performResume();
  }, [cartItems.length, draftBusy, performResume]);

  const handleDiscardDraft = useCallback(async () => {
    if (draftBusy) return;
    setDraftBusy(true);
    try {
      const response = await discardMyDraft();
      if (response.success) {
        setDraft(null);
        toast.success("Saved checkout discarded");
      } else {
        toast.error(response.message || "Could not discard your saved checkout");
      }
    } catch {
      toast.error("Could not discard your saved checkout");
    } finally {
      setDraftBusy(false);
    }
  }, [draftBusy]);

  // Fetch user orders from API
  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await getOrders();
        if (response.success && response.data) {
          setOrders(response.data.orders);
        }
      } catch (error) {
        console.error("Failed to fetch orders:", error);
      } finally {
        setOrdersLoading(false);
      }
    }
    fetchOrders();
  }, [ordersRefreshKey]);

  // Show loading state if profile is not loaded yet
  if (!profile) {
    return (
      <PageSkeleton label="Loading your profile">
        <div className="space-y-5">
          <SkeletonCard className="h-40 shadow-none" />
          <SkeletonCard className="h-56 shadow-none" />
        </div>
      </PageSkeleton>
    );
  }

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* ── Banner ── */}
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
            {activeTab === "overview" ? (
              <span className="text-white">Overview</span>
            ) : (
              <>
                <Link href={TAB_PATHS.overview} className="hover:text-white transition-colors">
                  Overview
                </Link>
                <span>/</span>
                <span className="text-white">
                  {USER_TABS.find((t) => t.id === activeTab)?.label}
                </span>
              </>
            )}
          </nav>
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-full overflow-hidden ring-2 ring-white/30 shrink-0">
              <Image
                src={profile.avatar}
                alt={profile.name ? profile.name : "User Profile Picture."}
                fill
                className="object-cover"
                sizes="56px"
              />
            </div>
            <div>
              <h1 className="font-heading text-white text-2xl">{profile.name}</h1>
              <p className="font-body text-white/60 text-sm">{profile.email}</p>
            </div>
            {(profile.isAdmin || profile.isStaff) && (
              <div className="ml-auto flex flex-col items-end gap-2">
                <span className="font-body font-bold text-xs uppercase tracking-widest bg-amber-400 text-amber-900 px-3 py-1 rounded-full">
                  {profile.role === "MODERATOR" ? "Moderator" : "Admin"}
                </span>
                <Link
                  href="/admin/dashboard"
                  className="font-body text-xs font-semibold text-white underline underline-offset-2 hover:text-white/80"
                >
                  Open dashboard
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-300 mx-auto px-6 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* ── Sidebar tabs ── */}
          <aside className="w-full lg:w-56 shrink-0 space-y-4">
            {/* Saved checkout pill (Spec 040) — visible from every tab */}
            {draft && !draftLoading && (
              <Link
                href={TAB_PATHS.overview}
                className="block bg-ibd-navy rounded-2xl p-4 text-white hover:bg-ibd-dark transition-colors"
              >
                <p className="font-body font-bold text-xs uppercase tracking-widest text-white/60">
                  Saved checkout
                </p>
                <p className="font-body font-bold text-sm mt-1">
                  Resume checkout · {draft.itemCount} item{draft.itemCount !== 1 ? "s" : ""}
                </p>
                <p className="font-body text-xs text-white/60 mt-0.5">
                  {formatRs(Number(draft.total))} · expires{" "}
                  {new Date(draft.expiresAt).toLocaleDateString()}
                </p>
              </Link>
            )}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {USER_TABS.map((tab) => (
                <Link
                  key={tab.id}
                  href={TAB_PATHS[tab.id]}
                  aria-current={activeTab === tab.id ? "page" : undefined}
                  className={`w-full flex items-center gap-3 px-5 py-3.5 font-body text-sm font-bold transition-all duration-200 border-b border-gray-50 last:border-0 ${
                    activeTab === tab.id
                      ? "bg-ibd-navy text-white"
                      : "text-gray-600 hover:bg-ibd-cream hover:text-ibd-dark"
                  }`}
                >
                  <svg
                    className="w-4 h-4 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
                  </svg>
                  {tab.label}
                  {tab.id === "wishlist" && wishlist.length > 0 && (
                    <span
                      className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${activeTab === "wishlist" ? "bg-white/20 text-white" : "bg-ibd-navy/10 text-ibd-navy"}`}
                    >
                      {wishlist.length}
                    </span>
                  )}
                  {tab.id === "orders" && orders.length > 0 && (
                    <span
                      className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${activeTab === "orders" ? "bg-white/20 text-white" : "bg-ibd-navy/10 text-ibd-navy"}`}
                    >
                      {orders.length}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </aside>

          {/* ── Main content ── */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                exit="hidden"
              >
                <h2 className="sr-only">{USER_TABS.find((t) => t.id === activeTab)?.label}</h2>
                {activeTab === "overview" && (
                  <ProfileTab
                    profile={profile}
                    defaultAddress={defaultAddress}
                    orders={orders}
                    draft={draft}
                    draftLoading={draftLoading}
                    draftBusy={draftBusy}
                    onResume={handleResumeDraft}
                    onDiscard={handleDiscardDraft}
                  />
                )}
                {activeTab === "addresses" && <AddressesTab />}
                {activeTab === "orders" && (
                  <OrdersTab
                    orders={orders}
                    ordersLoading={ordersLoading}
                    onRefreshOrders={() => setOrdersRefreshKey((k) => k + 1)}
                  />
                )}
                {activeTab === "wishlist" && <WishlistTab />}
                {activeTab === "settings" && (
                  <SettingsTab
                    profile={profile}
                    defaultAddress={defaultAddress}
                    addressesLoading={addressesLoading}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Resume replaces the cart — confirm before swapping (Spec 040) */}
      <ConfirmDialog
        open={confirmResume}
        title="Resume saved checkout"
        message="Resuming replaces the items currently in your cart with your saved checkout. Continue?"
        confirmLabel="Resume"
        tone="navy"
        busy={draftBusy}
        onConfirm={() => {
          setConfirmResume(false);
          void performResume();
        }}
        onCancel={() => setConfirmResume(false)}
      />
    </div>
  );
}

// ─── Overview Tab (Spec 040 — was the Profile tab) ────────────
function ProfileTab({
  profile,
  defaultAddress,
  orders,
  draft,
  draftLoading,
  draftBusy,
  onResume,
  onDiscard,
}: {
  profile: UserProfile;
  defaultAddress: Address | null;
  orders: Order[];
  draft: ActiveDraftSummary | null;
  draftLoading: boolean;
  draftBusy: boolean;
  onResume: () => void;
  onDiscard: () => void;
}) {
  const { items, wishlist } = useCartStore();

  const stats = [
    { label: "Total Orders", value: orders.length },
    { label: "Items in Cart", value: items.reduce((s, i) => s + i.quantity, 0) },
    { label: "Wishlist Items", value: wishlist.length },
    { label: "Delivered Orders", value: orders.filter((o) => o.status === "DELIVERED").length },
  ];

  return (
    <div className="space-y-6">
      {/* Saved checkout — the abandoned-checkout recovery card (Spec 040) */}
      {draftLoading ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-3">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-ibd-navy border-t-transparent" />
          <p className="font-body text-xs text-gray-500">Checking for a saved checkout…</p>
        </div>
      ) : draft ? (
        <div className="bg-ibd-navy rounded-2xl p-5 text-white">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="font-body font-bold text-xs uppercase tracking-widest text-white/60">
                Continue your checkout
              </p>
              <p className="font-body font-bold text-base mt-1">
                {draft.itemCount} item{draft.itemCount !== 1 ? "s" : ""} · {formatRs(draft.total)}
              </p>
              <p className="font-body text-xs text-white/60 mt-0.5">
                Saved {new Date(draft.updatedAt).toLocaleDateString()} · expires{" "}
                {new Date(draft.expiresAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex -space-x-2">
              {draft.items.slice(0, 3).map((item) => (
                <div
                  key={item.productId}
                  className={`relative w-9 h-9 rounded-lg overflow-hidden border-2 border-ibd-navy bg-white ${
                    item.unavailable ? "opacity-40" : ""
                  }`}
                >
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name ?? "Product"}
                      fill
                      className="object-cover"
                      sizes="36px"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="font-body text-[9px] text-gray-400">N/A</span>
                    </div>
                  )}
                </div>
              ))}
              {draft.items.length > 3 && (
                <div className="w-9 h-9 rounded-lg overflow-hidden border-2 border-ibd-navy bg-white/20 flex items-center justify-center">
                  <span className="font-body text-[10px] font-bold">+{draft.items.length - 3}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 mt-4">
            <button
              onClick={onResume}
              disabled={draftBusy}
              className="flex-1 px-4 py-2.5 bg-white text-ibd-navy font-body font-bold text-sm rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              {draftBusy ? "Preparing…" : "Resume checkout"}
            </button>
            <button
              onClick={onDiscard}
              disabled={draftBusy}
              className="px-4 py-2.5 bg-transparent border border-white/30 text-white/80 font-body font-bold text-sm rounded-xl hover:bg-white/10 transition-colors disabled:opacity-50"
            >
              Discard
            </button>
          </div>
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center"
          >
            <p className="font-heading text-ibd-navy text-3xl">{s.value}</p>
            <p className="font-body text-xs text-gray-500 uppercase tracking-widest mt-1">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* Profile card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="relative w-16 h-16 rounded-full overflow-hidden ring-4 ring-ibd-navy/10">
            <Image
              src={profile.avatar}
              alt={profile.name ? profile.name : "User Profile Picture."}
              fill
              className="object-cover"
              sizes="64px"
            />
          </div>
          <div>
            <h2 className="font-body font-bold text-lg text-ibd-dark">{profile.name}</h2>
            <p className="font-body text-sm text-gray-500">{profile.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: "Phone", value: profile.phone },
            // City/Address come from the address book's default entry, not the
            // profile API — which has no such fields (these rows used to be "—").
            { label: "City", value: defaultAddress?.city ?? "" },
            {
              label: "Address",
              value: defaultAddress
                ? [defaultAddress.addressLine1, defaultAddress.addressLine2]
                    .filter(Boolean)
                    .join(", ")
                : "",
            },
          ].map(({ label, value }) => (
            <div key={label} className={label === "Address" ? "sm:col-span-2" : ""}>
              <p className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-0.5">
                {label}
              </p>
              <p className="font-body text-sm text-ibd-dark">{value || "—"}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent orders preview */}
      {orders.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark">
              Recent Orders
            </h3>
            <Link
              href={TAB_PATHS.orders}
              className="font-body font-bold text-xs text-ibd-navy hover:text-ibd-dark transition-colors"
            >
              View All Orders →
            </Link>
          </div>
          <div className="space-y-3">
            {orders.slice(0, 2).map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
              >
                <div>
                  <p className="font-body font-bold text-sm text-ibd-dark">
                    {humanOrderNumber(order)}
                  </p>
                  <p className="font-body text-xs text-gray-400">
                    {new Date(order.createdAt).toLocaleDateString()} · {formatRs(order.total)}
                  </p>
                </div>
                <span
                  className={`font-body font-bold text-xs px-2.5 py-1 rounded-full border ${getStatusBadge(order).cls}`}
                >
                  {getStatusBadge(order).label}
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
function OrdersTab({
  orders,
  ordersLoading,
  onRefreshOrders,
}: {
  orders: Order[];
  ordersLoading: boolean;
  onRefreshOrders?: () => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"details" | "tracking">("details");
  // Receipt re-upload modal (Spec 039 — PAYMENT_REJECTED recovery)
  const [reUploadOrderId, setReUploadOrderId] = useState<string | null>(null);

  if (ordersLoading) {
    return <AdminCardListSkeleton label="Loading your orders" rows={3} className="space-y-4" />;
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
        <p className="text-4xl mb-3">📦</p>
        <h3 className="font-heading text-xl text-ibd-dark mb-2">No orders yet</h3>
        <p className="font-body text-sm text-gray-500 mb-6">
          Start shopping to see your orders here.
        </p>
        <Link href="/products" className="btn-primary">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div
          key={order.id}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
        >
          {/* Order header */}
          <div className="p-5">
            <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
              <div>
                <p className="font-body font-bold text-base text-ibd-dark">
                  {humanOrderNumber(order)}
                </p>
                <p className="font-body text-xs text-gray-400">
                  {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`font-body font-bold text-xs px-3 py-1 rounded-full border ${getStatusBadge(order).cls}`}
                >
                  {getStatusBadge(order).label}
                </span>
                <button
                  onClick={() => {
                    setExpandedId(expandedId === order.id ? null : order.id);
                    if (expandedId !== order.id) setActiveTab("details");
                  }}
                  className="flex items-center gap-1.5 font-body text-xs text-ibd-navy hover:text-ibd-dark transition-colors"
                >
                  {expandedId === order.id ? "Hide Details" : "View Details"}
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${expandedId === order.id ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-gray-50 pt-3">
              {groupOrderLines(order.items)
                .slice(0, 2)
                .map((entry, i) =>
                  entry.kind === "kit" ? (
                    <div key={entry.groupId} className="flex items-center justify-between gap-3">
                      <span className="font-body text-sm text-gray-600">
                        {entry.name} (kit) × {entry.quantity}
                      </span>
                      <span className="font-body text-sm font-bold text-ibd-dark">
                        {formatRs(entry.total)}
                      </span>
                    </div>
                  ) : (
                    <div key={i} className="flex items-center justify-between gap-3">
                      <span className="font-body text-sm text-gray-600">
                        {entry.item.productName}
                        {orderItemVariantLabel(entry.item)
                          ? ` · ${orderItemVariantLabel(entry.item)}`
                          : ""}{" "}
                        × {entry.item.quantity}
                      </span>
                      <span className="font-body text-sm font-bold text-ibd-dark">
                        {formatRs(entry.item.totalPrice)}
                      </span>
                    </div>
                  ),
                )}
              {groupOrderLines(order.items).length > 2 && (
                <p className="font-body text-xs text-gray-400 italic">
                  +{groupOrderLines(order.items).length - 2} more item
                  {groupOrderLines(order.items).length - 2 !== 1 ? "s" : ""}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              <span className="font-body font-bold text-sm text-gray-500">Total</span>
              <span className="font-body font-bold text-base text-ibd-navy">
                {formatRs(order.total)}
              </span>
            </div>
          </div>

          {/* Order Details Accordion with Tabs */}
          <AnimatePresence initial={false}>
            {expandedId === order.id && (
              <motion.div
                key="details"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: "easeInOut" as const }}
                className="overflow-hidden border-t border-gray-100"
              >
                {/* Rejected payment — recovery actions (Spec 039) */}
                {order.status === "PAYMENT_REJECTED" && (
                  <div className="px-5 py-4 bg-red-50/60 border-b border-red-100">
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
                      <div>
                        <p className="font-body font-bold text-sm text-red-800">Payment Rejected</p>
                        <p className="font-body text-xs text-red-700 mt-0.5">
                          {order.payment?.rejectedReason ??
                            "Your payment receipt could not be verified. Please upload a new receipt and our team will verify it again."}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        onClick={() => setReUploadOrderId(order.id)}
                        className="flex-1 px-4 py-2.5 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
                      >
                        Upload New Receipt
                      </button>
                      <a
                        href="mailto:support@ibd.com?subject=Payment%20Rejection%20Help"
                        className="flex-1 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 font-body font-bold text-xs rounded-xl hover:bg-gray-50 transition-all text-center"
                      >
                        Contact Support
                      </a>
                    </div>
                  </div>
                )}

                {/* Tabs */}
                <div className="flex border-b border-gray-100 bg-gray-50/50">
                  <button
                    onClick={() => setActiveTab("details")}
                    className={`flex-1 px-5 py-3 font-body font-bold text-sm transition-all ${
                      activeTab === "details"
                        ? "text-ibd-navy border-b-2 border-ibd-navy bg-white"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    Order Details
                  </button>
                  <button
                    onClick={() => setActiveTab("tracking")}
                    className={`flex-1 px-5 py-3 font-body font-bold text-sm transition-all ${
                      activeTab === "tracking"
                        ? "text-ibd-navy border-b-2 border-ibd-navy bg-white"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    Track Order
                  </button>
                </div>

                {/* Tab Content */}
                <AnimatePresence mode="wait">
                  {activeTab === "details" ? (
                    <OrderDetailsTab key="details" order={order} />
                  ) : (
                    <motion.div
                      key="tracking"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                    >
                      <OrderTracking order={order} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}

      {/* Receipt re-upload modal (Spec 039 — PAYMENT_REJECTED recovery) */}
      <ReceiptReUploadModal
        orderId={reUploadOrderId ?? ""}
        open={!!reUploadOrderId}
        onClose={() => setReUploadOrderId(null)}
        onSuccess={() => {
          toast.success("Receipt uploaded — your order is back in the verification queue");
          onRefreshOrders?.();
        }}
      />
    </div>
  );
}

// ── Order Details Tab ──────────────────────────────────────────
function OrderDetailsTab({ order }: { order: Order }) {
  const { addItem } = useCartStore();
  const [copied, setCopied] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReorder = async () => {
    setReordering(true);
    try {
      let addedCount = 0;
      const unavailableItems: string[] = [];
      const needOption: string[] = [];

      // Fetch current product data for each order item
      for (const item of order.items) {
        try {
          // Import is at top of file, use the action here
          const { getProductById } = await import("@/app/actions/products");
          const productResponse = await getProductById(item.productId);

          if (productResponse.success && productResponse.data) {
            const product = productResponse.data;

            // The same size or colour as before, at today's price (spec 048)
            const result = reorderLine(item, product);
            if (!result.ok) {
              (result.reason === "needs-option" ? needOption : unavailableItems).push(
                item.productName,
              );
              continue;
            }
            addItem(result.line, item.quantity);

            addedCount++;
          } else {
            unavailableItems.push(item.productName);
          }
        } catch (error) {
          console.error(`Failed to fetch product ${item.productId}:`, error);
          unavailableItems.push(item.productName);
        }
      }

      // Show appropriate message
      const parts: string[] = [];
      if (addedCount > 0) {
        parts.push(`✓ ${addedCount} item${addedCount !== 1 ? "s" : ""} added to cart!`);
      }
      if (needOption.length > 0) {
        parts.push(`⚠ Choose a size or colour on the product page for:\n${needOption.join(", ")}`);
      }
      if (unavailableItems.length > 0) {
        parts.push(
          `⚠ ${unavailableItems.length} item${unavailableItems.length !== 1 ? "s" : ""} unavailable:\n${unavailableItems.join(", ")}`,
        );
      }
      alert(parts.join("\n\n") || "⚠ All items from this order are currently unavailable.");
    } catch (error) {
      console.error("Reorder failed:", error);
      alert("Failed to reorder. Please try again.");
    } finally {
      setReordering(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!confirm("Are you sure you want to cancel this order?")) return;

    setCancelling(true);
    try {
      // TODO: Call cancel order API
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate API call
      alert("Order cancelled successfully");
    } catch {
      alert("Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const handleDownloadInvoice = () => {
    // TODO: Implement invoice download
    alert("Invoice download will be implemented soon");
  };

  // The server stored every amount when the order was placed (spec 057 FE 4c): show them as they are.
  const summaryRows = orderSummaryRows(order, order.items);

  return (
    <motion.div
      key="details-content"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
      className="p-6 space-y-6 bg-white"
    >
      {/* Order ID Section */}
      <div className="flex items-center justify-between p-4 bg-ibd-cream/30 rounded-xl border border-gray-100">
        <div>
          <p className="font-body text-xs text-gray-500 uppercase tracking-widest mb-1">Order ID</p>
          <p className="font-body font-bold text-lg text-ibd-dark">{order.id}</p>
        </div>
        <button
          onClick={copyOrderId}
          className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          {copied ? (
            <>
              <svg
                className="w-4 h-4 text-green-600"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
              <span className="font-body text-xs text-green-600 font-bold">Copied!</span>
            </>
          ) : (
            <>
              <svg
                className="w-4 h-4 text-gray-500"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"
                />
              </svg>
              <span className="font-body text-xs text-gray-600 font-bold">Copy ID</span>
            </>
          )}
        </button>
      </div>

      {/* Order Timeline */}
      <div>
        <h4 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-3">
          Order Timeline
        </h4>
        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="font-body text-sm text-gray-500">Order Placed:</span>
            <span className="font-body font-bold text-sm text-ibd-dark">
              {new Date(order.createdAt).toLocaleString()}
            </span>
          </div>
          {order.deliveredAt && (
            <div className="flex justify-between items-center">
              <span className="font-body text-sm text-gray-500">Delivered:</span>
              <span className="font-body font-bold text-sm text-green-600">
                {new Date(order.deliveredAt).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Order Items */}
      <div>
        <h4 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-3">
          Order Items
        </h4>
        <div className="space-y-3">
          {groupOrderLines(order.items).map((entry, idx) => {
            if (entry.kind === "kit") {
              return <OrderKitBlock key={entry.groupId} group={entry} audience="customer" />;
            }
            const item = entry.item;
            return (
              <div key={idx} className="flex items-start gap-4 p-3 bg-gray-50 rounded-xl">
                {/* Product Image */}
                <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white border border-gray-200 shrink-0">
                  <Image
                    src={item.product?.images?.[0]?.url || "/placeholder-product.svg"}
                    alt={item.productName}
                    fill
                    className="object-cover"
                    sizes="48px"
                  />
                </div>

                {/* Product Info */}
                <div className="flex-1 min-w-0">
                  {orderItemProductHref(item) ? (
                    <Link
                      href={orderItemProductHref(item)!}
                      className="font-body font-bold text-sm text-ibd-dark hover:text-ibd-navy transition-colors line-clamp-1"
                    >
                      {item.productName}
                    </Link>
                  ) : (
                    <span className="font-body font-bold text-sm text-ibd-dark line-clamp-1">
                      {item.productName}
                    </span>
                  )}
                  {orderItemVariantLabel(item) && (
                    <p className="font-body text-xs text-ibd-navy mt-0.5">
                      {orderItemVariantLabel(item)}
                    </p>
                  )}
                  <p className="font-body text-xs text-gray-500 mt-0.5">
                    {formatRs(item.unitPrice ?? item.price)} × {item.quantity}
                  </p>
                  <OrderLineDealNote item={item} />
                  <GiftWrapLine item={item} audience="customer" />
                  {orderItemProductHref(item) && (
                    <Link
                      href={orderItemProductHref(item)!}
                      className="font-body text-xs text-ibd-navy hover:underline mt-1 inline-block"
                    >
                      View Product →
                    </Link>
                  )}
                </div>

                {/* Price */}
                <div className="text-right shrink-0">
                  <p className="font-body font-bold text-sm text-ibd-dark">
                    {formatRs(item.totalPrice)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Price Breakdown */}
      <div className="border-t border-gray-100 pt-4">
        <h4 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-3">
          Price Summary
        </h4>
        <OrderSummaryRowsView rows={summaryRows} skin="account" />
      </div>

      {/* Shipping Address */}
      <div>
        <h4 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-3">
          Shipping Address
        </h4>
        <div className="p-4 bg-gray-50 rounded-xl">
          <p className="font-body font-bold text-sm text-ibd-dark">
            {order.shippingAddress.fullName}
          </p>
          <p className="font-body text-sm text-gray-600 mt-1">
            {order.shippingAddress.addressLine1}
          </p>
          {order.shippingAddress.addressLine2 && (
            <p className="font-body text-sm text-gray-600">{order.shippingAddress.addressLine2}</p>
          )}
          <p className="font-body text-sm text-gray-600">
            {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
            {order.shippingAddress.postalCode}
          </p>
          <p className="font-body text-sm text-gray-600">{order.shippingAddress.country}</p>
          <p className="font-body text-sm text-gray-600 mt-2">
            <span className="text-gray-400">Phone:</span> {order.shippingAddress.phoneNumber}
          </p>
        </div>
      </div>

      {/* Spec 052 §2 — courier details on the account order view */}
      <ShipmentDetails shipment={order.shipment} />

      {/* Payment Method */}
      <div>
        <h4 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-3">
          Payment Method
        </h4>
        {order.paymentMethod === "BANK_TRANSFER" ? (
          <BankTransferPaymentSection order={order} />
        ) : (
          <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <svg
              className="w-5 h-5 text-amber-600 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
              />
            </svg>
            <div>
              <p className="font-body font-bold text-sm text-amber-900">Cash on Delivery (COD)</p>
              <p className="font-body text-xs text-amber-700 mt-0.5">
                Payment will be collected upon delivery
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Order Notes */}
      {order.notes && (
        <div>
          <h4 className="font-body font-bold text-sm uppercase tracking-widest text-gray-500 mb-3">
            Order Notes
          </h4>
          <p className="font-body text-sm text-gray-600 p-4 bg-gray-50 rounded-xl italic">
            "{order.notes}"
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-100">
        {(order.status === "PENDING" || order.status === "CONFIRMED") && (
          <button
            onClick={handleCancelOrder}
            disabled={cancelling}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-red-200 text-red-700 font-body font-bold text-sm rounded-xl hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {cancelling ? (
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
                Cancelling...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
                Cancel Order
              </>
            )}
          </button>
        )}

        <button
          onClick={handleDownloadInvoice}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-ibd-navy text-ibd-navy font-body font-bold text-sm rounded-xl hover:bg-ibd-navy hover:text-white transition-colors"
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
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
            />
          </svg>
          Download Invoice
        </button>

        <button
          onClick={handleReorder}
          disabled={reordering}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {reordering ? (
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
              Adding to Cart...
            </>
          ) : (
            <>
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
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              Reorder
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}

// ── Order Tracking Timeline ────────────────────────────────────
type TrackingStage = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED";

const TRACKING_STAGES: TrackingStage[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

const STAGE_LABELS: Record<TrackingStage, string> = {
  PENDING: "Order Placed",
  CONFIRMED: "Order Confirmed",
  PROCESSING: "Being Prepared",
  SHIPPED: "Out for Delivery",
  DELIVERED: "Delivered",
};

const STAGE_ICONS: Record<TrackingStage, string> = {
  PENDING:
    "M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z",
  CONFIRMED:
    "M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z",
  PROCESSING:
    "M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
  SHIPPED:
    "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
  DELIVERED:
    "M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25",
};

/**
 * Bank-transfer payment section (Spec 039 — Feature 6).
 * Account used · verification status · rejection reason (if any) ·
 * receipt thumbnail. The thumbnail is fetched through the authenticated
 * GET /api/orders/:orderId/receipt/thumbnail route — the backend checks
 * ownership and returns a short-TTL signed URL that is never cached
 * client-side. COD orders keep the existing COD block untouched.
 */
const ACCOUNT_LABELS: Record<string, string> = {
  bank: "Bank Account",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
  nayapay: "Nayapay",
};

function BankTransferPaymentSection({ order }: { order: Order }) {
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [resourceType, setResourceType] = useState<"image" | "raw">("image");
  const [accountUsed, setAccountUsed] = useState<string | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(true);
  const [receiptAvailable, setReceiptAvailable] = useState(false);

  // Fetch a fresh short-TTL signed URL every time (never cache client-side)
  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- another order starts another signed-URL request; the flags belong to it
    setReceiptLoading(true);
    setReceiptAvailable(false);

    getReceiptThumbnail(order.id).then((response) => {
      if (cancelled) return;
      setReceiptLoading(false);
      if (response.success && response.data) {
        setReceiptUrl(response.data.receiptUrl);
        setResourceType(response.data.resourceType);
        setAccountUsed(response.data.accountUsed);
        setReceiptAvailable(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [order.id]);

  // Verification status derived from the order status
  const verification =
    order.status === "PENDING"
      ? { label: "Verification Pending", cls: "bg-orange-50 text-orange-700 border-orange-200" }
      : order.status === "PAYMENT_REJECTED"
        ? { label: "Payment Rejected", cls: "bg-red-50 text-red-700 border-red-200" }
        : { label: "Payment Verified", cls: "bg-green-50 text-green-700 border-green-200" };

  // Rejection reason (if any) — present when the backend includes Payment data
  const rejectedReason = (order as Order & { payment?: { rejectedReason?: string } }).payment
    ?.rejectedReason;

  return (
    <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl">
      <div className="flex items-center gap-3 mb-3">
        <svg
          className="w-5 h-5 text-ibd-navy shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z"
          />
        </svg>
        <div className="flex-1">
          <p className="font-body font-bold text-sm text-ibd-dark">Bank Transfer</p>
          <p className="font-body text-xs text-gray-500 mt-0.5">
            via {ACCOUNT_LABELS[accountUsed ?? ""] ?? "Bank / Mobile Wallet"}
          </p>
        </div>
        <span
          className={`font-body font-bold text-xs px-2.5 py-1 rounded-full border shrink-0 ${verification.cls}`}
        >
          {verification.label}
        </span>
      </div>

      {/* Rejection reason (if any) */}
      {order.status === "PAYMENT_REJECTED" && rejectedReason && (
        <p className="font-body text-xs text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-3">
          Reason: {rejectedReason}
        </p>
      )}

      {/* Receipt thumbnail — customers see only their own receipt */}
      {receiptLoading && (
        <div className="flex items-center gap-2 font-body text-xs text-gray-400">
          <div className="w-3.5 h-3.5 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
          Loading receipt…
        </div>
      )}
      {!receiptLoading &&
        receiptAvailable &&
        receiptUrl &&
        (resourceType === "image" ? (
          <div className="mt-1">
            <p className="font-body text-xs uppercase tracking-widest text-gray-400 mb-1.5">
              Receipt
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={receiptUrl}
              alt="Payment receipt"
              className="w-28 h-28 object-cover rounded-lg border border-gray-200 cursor-zoom-in"
              onClick={() => window.open(receiptUrl, "_blank", "noopener")}
            />
          </div>
        ) : (
          <a
            href={receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-body text-xs font-bold text-ibd-navy hover:underline mt-1"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
              />
            </svg>
            View Receipt (PDF)
          </a>
        ))}
      {!receiptLoading && !receiptAvailable && (
        <p className="font-body text-xs text-gray-400 mt-1">Receipt preview unavailable</p>
      )}
    </div>
  );
}

// Maps each OrderStatus to which stage index is active (0-based)
const STATUS_TO_STAGE_INDEX: Record<string, number> = {
  PENDING: 0,
  CONFIRMED: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
};

function OrderTracking({ order }: { order: Order }) {
  const activeIndex = STATUS_TO_STAGE_INDEX[order.status] ?? -1;

  // Cancelled state
  if (order.status === "CANCELLED") {
    return (
      <div className="px-6 pb-6 pt-2 border-t border-gray-100">
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-xl">
          <svg
            className="w-5 h-5 text-red-500 shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
          <div>
            <p className="font-body font-bold text-sm text-red-700">Order Cancelled</p>
            <p className="font-body text-xs text-red-700 mt-0.5">
              This order was cancelled. Any payment will be refunded within 5–7 business days.
            </p>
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
          <svg
            className="w-5 h-5 text-orange-700 shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3"
            />
          </svg>
          <div>
            <p className="font-body font-bold text-sm text-orange-700">Order Refunded</p>
            <p className="font-body text-xs text-orange-700 mt-0.5">
              Your refund has been processed. Please allow 5–7 business days to reflect in your
              account.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 pb-6 pt-3 border-t border-gray-100 bg-ibd-cream/40">
      <p className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-5">
        Order Tracking
      </p>

      {/* Estimated delivery banner */}
      {order.status !== "DELIVERED" && (
        <div className="mb-5 p-3.5 bg-white border border-gray-100 rounded-xl flex items-center gap-3">
          <svg
            className="w-5 h-5 text-ibd-navy shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 9v7.5"
            />
          </svg>
          <div>
            <p className="font-body text-xs text-gray-400">Estimated Delivery</p>
            <p className="font-body font-bold text-sm text-ibd-dark">
              {`${STANDARD_DELIVERY_DAYS} business days`}
            </p>
          </div>
        </div>
      )}

      {/* Spec 052 §2 — courier, copyable number and https tracking link */}
      <ShipmentDetails shipment={order.shipment} className="mb-5" />

      {/* Timeline */}
      <div className="relative">
        {TRACKING_STAGES.map((stage, i) => {
          const isDone = i < activeIndex;
          const isActive = i === activeIndex;
          const isFuture = i > activeIndex;
          const isLast = i === TRACKING_STAGES.length - 1;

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
                    isActive
                      ? "bg-ibd-navy border-ibd-navy shadow-lg shadow-ibd-navy/25"
                      : isDone
                        ? "bg-ibd-navy border-ibd-navy"
                        : "bg-white border-gray-200"
                  }`}
                >
                  {isDone ? (
                    <svg
                      className="w-4 h-4 text-white"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  ) : (
                    <svg
                      className={`w-4 h-4 ${isActive ? "text-white" : "text-gray-300"}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d={STAGE_ICONS[stage]} />
                    </svg>
                  )}
                </motion.div>
              </div>

              {/* Stage text */}
              <div className={`pb-6 flex-1 min-w-0 ${isLast ? "pb-0" : ""}`}>
                <div className="flex items-center gap-2 mt-1.5">
                  <p
                    className={`font-body font-bold text-sm leading-none ${
                      isActive ? "text-ibd-navy" : isDone ? "text-ibd-dark" : "text-gray-300"
                    }`}
                  >
                    {STAGE_LABELS[stage]}
                  </p>
                  {isActive && (
                    <span className="font-body font-bold text-xs uppercase tracking-widest text-white bg-ibd-navy px-2 py-0.5 rounded-full leading-none">
                      Current
                    </span>
                  )}
                </div>
                <p
                  className={`font-body text-xs mt-1 ${isDone ? "text-gray-400" : isFuture ? "text-gray-200" : "text-gray-400"}`}
                >
                  {isDone
                    ? new Date(order.createdAt).toLocaleDateString()
                    : isActive
                      ? "In progress"
                      : "Pending"}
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
  const { wishlist } = useCartStore();
  const { data: session } = useSession();
  const isGuest = !session?.user;

  if (wishlist.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
        <p className="text-4xl mb-3">🤍</p>
        <h3 className="font-heading text-xl text-ibd-dark mb-2">Your wishlist is empty</h3>
        <p className="font-body text-sm text-gray-500 mb-6">
          Save items you love to find them later.
        </p>
        <Link href="/products" className="btn-primary">
          Explore Products
        </Link>
        {isGuest && (
          <p className="font-body text-xs text-gray-400 mt-6">
            Saved on this device —{" "}
            <Link href="/login" className="underline hover:text-ibd-navy">
              sign in
            </Link>{" "}
            to keep your wishlist across devices.
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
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
              <Link
                href={`/product/${item.slug}`}
                className="relative aspect-4/3 block overflow-hidden bg-gray-50"
              >
                <Image
                  src={item.images?.[0]?.url || "/placeholder-product.svg"}
                  alt={item.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 640px) 100vw, 50vw"
                />
              </Link>
              <div className="p-4 space-y-3">
                <div>
                  <p className="font-body text-xs text-ibd-navy uppercase tracking-widest">
                    {item.categories && item.categories.length > 0
                      ? item.categories[0].category.name
                      : "Uncategorized"}
                  </p>
                  <Link href={`/product/${item.slug}`}>
                    <h3 className="font-body font-bold text-sm text-ibd-dark hover:text-ibd-navy transition-colors">
                      {item.name}
                    </h3>
                  </Link>
                  <p className="font-body font-bold text-ibd-navy text-sm mt-0.5">
                    {cardPrice(item).from && (
                      <span className="font-normal text-xs text-gray-500 mr-1">From</span>
                    )}
                    {formatRs(cardPrice(item).amount)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <AddToCartButton product={item} type="profileWishlist" />
                  <WishListButton product={item} type="profileWishlist" />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {isGuest && (
        <p className="font-body text-xs text-gray-400 mt-4 text-center">
          Saved on this device —{" "}
          <Link href="/login" className="underline hover:text-ibd-navy">
            sign in
          </Link>{" "}
          to keep your wishlist across devices.
        </p>
      )}
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────
function SettingsTab({
  profile,
  defaultAddress,
  addressesLoading,
}: {
  profile: UserProfile;
  defaultAddress: Address | null;
  addressesLoading: boolean;
}) {
  const { updateProfile } = useUserStore();
  const logout = useLogout();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [loggingOut, setLoggingOut] = useState(false);
  const [form, setForm] = useState(profile);

  // Password change state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordChanging, setPasswordChanging] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Delete account state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Update form when profile changes (adjusted during render)
  const [formProfile, setFormProfile] = useState(profile);
  if (formProfile !== profile) {
    setFormProfile(profile);
    setForm(profile);
  }

  // Persist to the backend via PUT /users/profile (Spec 040). The zustand store
  // alone does not survive a reload, which is why profile edits used to vanish.
  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const checked = checkProfileForm(form, profile.phone);
    setFieldErrors(checked.errors);
    if (!checked.data) return;
    setSaving(true);

    try {
      const response = await updateUserProfile(checked.data);

      if (response.success && response.data) {
        // Mirror the server's values into the store so the banner stays in
        // sync without a refetch
        updateProfile({
          ...form,
          name: response.data.fullName,
          phone: response.data.phoneNumber ?? form.phone,
        });
        setSaved(true);
        toast.success("Profile updated");
        setTimeout(() => setSaved(false), 2500);
      } else {
        toast.error(response.message || "Could not update your profile");
      }
    } catch {
      toast.error("Could not update your profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  const handlePasswordChange = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordError("");

    // Validation
    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
      setPasswordError("All fields are required");
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }

    if (passwordForm.currentPassword === passwordForm.newPassword) {
      setPasswordError("New password must be different from current password");
      return;
    }

    setPasswordChanging(true);

    try {
      const { changePassword } = await import("@/app/actions/auth");
      const result = await changePassword(passwordForm.currentPassword, passwordForm.newPassword);

      if (!result.success) {
        // Spec 050 §2: a rate-limited password change shows the wait window.
        const { getRateLimitMessage } = await import("@/lib/errors");
        setPasswordError(
          result.error?.code === "RATE_LIMIT_EXCEEDED"
            ? getRateLimitMessage(result.error.details)
            : result.message || "Failed to change password",
        );
        return;
      }

      // Spec 050 §1: the backend signs out every device on a password change,
      // including this one, so leave cleanly instead of letting the next call fail.
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password changed. Please sign in again.");
      await signOut({ callbackUrl: "/login?error=PasswordChanged" });
    } catch {
      setPasswordError("An error occurred. Please try again.");
    } finally {
      setPasswordChanging(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDeleteError("");

    // For non-OAuth users, password is required
    const isOAuthUser = profile.googleId;
    if (!isOAuthUser && !deletePassword) {
      setDeleteError("Password is required to delete your account");
      return;
    }

    setDeleting(true);

    try {
      const { deleteAccount } = await import("@/app/actions/auth");
      const result = await deleteAccount(isOAuthUser ? undefined : deletePassword);

      if (!result.success) {
        setDeleteError(result.message || "Failed to delete account");
        return;
      }

      // Success - logout and redirect
      await logout();
    } catch {
      setDeleteError("An error occurred. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Personal info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">
          Personal Information
        </h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="accountshell-full-name" className={labelCls}>
                Full Name
              </label>
              <input
                id="accountshell-full-name"
                type="text"
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  setFieldErrors((errors) => ({ phone: errors.phone }));
                }}
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? "accountshell-full-name-error" : undefined}
                className={inputCls}
                placeholder="Your name"
              />
              {fieldErrors.name && (
                <p
                  id="accountshell-full-name-error"
                  className="font-body text-xs text-red-700 mt-1"
                >
                  {fieldErrors.name}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="accountshell-email" className={labelCls}>
                Email
              </label>
              {/* The API's PUT /users/profile accepts only fullName and phoneNumber,
                  and email is the sign-in identity — so it is shown, not editable.
                  An editable field here silently discarded every change. */}
              <input
                id="accountshell-email"
                type="email"
                value={form.email}
                readOnly
                aria-readonly="true"
                className={readOnlyCls}
              />
              <p className="font-body text-xs text-gray-400 mt-1">
                Your email is your sign-in ID and can&apos;t be changed here.
              </p>
            </div>
            <div>
              <label htmlFor="accountshell-phone" className={labelCls}>
                Phone
              </label>
              <input
                id="accountshell-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => {
                  setForm({ ...form, phone: e.target.value });
                  setFieldErrors((errors) => ({ name: errors.name }));
                }}
                aria-invalid={!!fieldErrors.phone}
                aria-describedby={fieldErrors.phone ? "accountshell-phone-error" : undefined}
                className={inputCls}
                placeholder="0300 1234567"
              />
              {fieldErrors.phone && (
                <p id="accountshell-phone-error" className="font-body text-xs text-red-700 mt-1">
                  {fieldErrors.phone}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="btn-primary" disabled={saving}>
              Save Changes
            </button>
            <AnimatePresence>
              {saved && (
                <motion.span
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="font-body text-sm text-green-600 flex items-center gap-1.5"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  Saved!
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </form>
      </div>

      {/* Delivery address — read-only, from the address book (Spec 040 §5/§6).
          The profile API has no address/city fields, so instead of inputs that
          could never persist, the default saved address is shown here and is
          managed on /user/addresses. */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark">
            Delivery Address
          </h3>
          <Link
            href="/user/addresses"
            className="font-body font-bold text-xs text-ibd-navy hover:text-ibd-dark transition-colors"
          >
            Manage addresses
          </Link>
        </div>

        {addressesLoading ? (
          <p className="font-body text-sm text-gray-500">Loading your saved address…</p>
        ) : defaultAddress ? (
          <div className="p-4 bg-ibd-cream/30 rounded-xl border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <p className="font-body font-bold text-sm text-ibd-dark truncate">
                {defaultAddress.fullName}
              </p>
              {defaultAddress.isDefault && (
                <span className="font-body text-[10px] font-bold uppercase tracking-widest text-ibd-navy bg-ibd-navy/10 px-2 py-0.5 rounded-full shrink-0">
                  Default
                </span>
              )}
            </div>
            <div className="space-y-0.5 font-body text-sm text-gray-600">
              <p>{defaultAddress.addressLine1}</p>
              {defaultAddress.addressLine2 && <p>{defaultAddress.addressLine2}</p>}
              <p>
                {defaultAddress.city}, {defaultAddress.state} {defaultAddress.postalCode}
              </p>
              <p>{defaultAddress.country}</p>
              <p className="pt-1 text-gray-500">{defaultAddress.phoneNumber}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="font-body text-sm text-gray-500">
              No saved address yet — add one to check out faster next time.
            </p>
            <Link
              href="/user/addresses"
              className="tap-link font-body font-bold text-xs text-ibd-navy hover:text-ibd-dark transition-colors"
            >
              Add an address
            </Link>
          </div>
        )}
      </div>

      {/* Change password */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">
          Change Password
        </h3>
        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-sm">
          <div>
            <label htmlFor="accountshell-current-password" className={labelCls}>
              Current Password
            </label>
            <input
              id="accountshell-current-password"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
              className={inputCls}
              placeholder="••••••••"
              disabled={passwordChanging}
            />
          </div>
          <div>
            <label htmlFor="accountshell-new-password" className={labelCls}>
              New Password
            </label>
            <input
              id="accountshell-new-password"
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className={inputCls}
              placeholder="••••••••"
              disabled={passwordChanging}
            />
            <p className="font-body text-xs text-gray-400 mt-1">Must be at least 8 characters</p>
          </div>
          <div>
            <label htmlFor="accountshell-confirm-new-password" className={labelCls}>
              Confirm New Password
            </label>
            <input
              id="accountshell-confirm-new-password"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
              }
              className={inputCls}
              placeholder="••••••••"
              disabled={passwordChanging}
            />
          </div>

          {/* Error Message */}
          {passwordError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
              <p className="font-body text-sm text-red-700">{passwordError}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={passwordChanging}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {passwordChanging ? (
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
                Updating...
              </>
            ) : (
              "Update Password"
            )}
          </button>
        </form>
      </div>

      {/* Logout */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-2">
          Sign Out
        </h3>
        <p className="font-body text-sm text-gray-500 mb-4">
          Sign out of your account. You can sign back in anytime.
        </p>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="font-body font-bold text-sm text-ibd-navy border-2 border-ibd-navy px-5 py-2.5 rounded-xl hover:bg-ibd-navy hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {loggingOut ? (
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
              Signing Out...
            </>
          ) : (
            <>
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
                  d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                />
              </svg>
              Sign Out
            </>
          )}
        </button>
      </div>

      {/* Danger zone */}
      <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6">
        <h3 className="font-body font-bold text-sm uppercase tracking-widest text-red-600 mb-2">
          Danger Zone
        </h3>
        <p className="font-body text-sm text-gray-500 mb-4">
          Permanently delete your account and all associated data. This action cannot be undone.
        </p>
        <button
          onClick={() => setShowDeleteDialog(true)}
          className="font-body font-bold text-sm text-red-700 border-2 border-red-200 px-5 py-2.5 rounded-xl hover:bg-red-50 transition-colors"
        >
          Delete Account
        </button>
      </div>

      {/* Delete Account Confirmation Dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="font-body font-bold text-lg text-gray-900 mb-2">Delete Account</h3>
            <p className="font-body text-sm text-gray-600 mb-6">
              This will permanently delete your account and all associated data. This action cannot
              be undone.
              {profile.googleId ? "" : " Please enter your password to confirm."}
            </p>

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              {/* Password input for non-OAuth users */}
              {!profile.googleId && (
                <div>
                  <label htmlFor="accountshell-password" className={labelCls}>
                    Password
                  </label>
                  <input
                    id="accountshell-password"
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className={inputCls}
                    placeholder="Enter your password"
                    disabled={deleting}
                    autoFocus
                  />
                </div>
              )}

              {/* Error Message */}
              {deleteError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                  <p className="font-body text-sm text-red-700">{deleteError}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setDeletePassword("");
                    setDeleteError("");
                  }}
                  disabled={deleting}
                  className="flex-1 font-body font-bold text-sm text-gray-700 border-2 border-gray-200 px-5 py-2.5 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting}
                  className="flex-1 font-body font-bold text-sm text-white bg-red-600 px-5 py-2.5 rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {deleting ? (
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
                      Deleting...
                    </>
                  ) : (
                    "Delete Account"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
