"use client";

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { thrownFields } from "@/lib/errors";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { formatRs } from "@/lib/shipping";
import { regionLabel } from "@/lib/deliveryRegions";
import { groupOrderLines, orderSummaryRows } from "@/lib/orderPricing";
import {
  OrderKitBlock,
  OrderLineDealNote,
  OrderSummaryRowsView,
} from "@/components/order/OrderPricingParts";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { humanOrderNumber } from "@/lib/orderNumber";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Gift } from "lucide-react";
import {
  getAllOrders,
  updateOrderStatus,
  updateOrderPaymentStatus,
  setOrderItemWrapped,
} from "@/app/actions/admin";
import GiftWrapLine from "@/components/order/GiftWrapLine";
import { orderItemProductHref, orderItemVariantLabel } from "@/lib/orderItem";
import { findLinkedOrder, linkedOrderRef } from "@/lib/adminOrderLink";
import { getOrderById } from "@/app/actions/orders";
import { wrapProgress, type WrapProgress } from "@/lib/giftWrap";
import { manualChannelLabel, toAmount } from "@/lib/manualOrder";
import { STATUS_LABELS, STATUS_BADGE } from "@/lib/orderStatus";
import OrderFilterSelects from "@/components/admin/OrderFilterSelects";
import { matchesOrderFilter, readOrderFilter, type OrderFilterValues } from "@/lib/orderFilters";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { customerWhatsAppUrl } from "@/lib/whatsapp";
import OrderReviewLink from "@/components/admin/OrderReviewLink";
import { verifyOrderPayment } from "@/app/actions/adminPayment";
import { REJECT_QUICK_REASONS } from "@/app/admin/payment-verification/rejectReasons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { Order, OrderStatus, ShipmentInput } from "@/types/api";
import { toast } from "sonner";
import CourierPanel, { CourierFields } from "@/components/admin/CourierPanel";
import {
  emptyCourierForm,
  hasAnyCourierField,
  validateCourierFields,
  type CourierFormValues,
} from "@/lib/courier";

export const dynamic = "force-dynamic";

// ─── Shared helpers (admin orders UI) ─────────────────────────────────

const PAYMENT_ACCOUNT_LABELS: Record<string, string> = {
  bank: "Bank Account",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
  nayapay: "Nayapay",
};

/**
 * Guest orders have no linked user account — the customer is identified by the
 * email/phone captured at checkout (spec 027/033/039). Badge marks them at a glance.
 */
const WRAP_BADGE: Record<Exclude<WrapProgress, "none">, { label: string; cls: string }> = {
  todo: { label: "Gift wrap · to wrap", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  done: { label: "Gift wrap · wrapped", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  waiting: { label: "Gift wrap", cls: "bg-gray-50 text-gray-600 border-gray-200" },
  missed: { label: "Gift wrap · not wrapped", cls: "bg-gray-50 text-gray-500 border-gray-200" },
};

/** Where this order stands on gift wrap, so a finished or missed wrap can still be spotted in the list. */
function WrapBadge({ progress }: { progress: WrapProgress }) {
  if (progress === "none") return null;
  const { label, cls } = WRAP_BADGE[progress];
  return (
    <span
      className={`inline-flex items-center gap-1 font-body text-[11px] font-bold px-2 py-0.5 rounded-full border ${cls}`}
    >
      <Gift className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}

function GuestBadge() {
  return (
    <span className="font-body text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
      GUEST
    </span>
  );
}

/** Compact relative time for card headers */
function timeAgo(date: string): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString("en-US", { dateStyle: "medium" });
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "amount-desc", label: "Amount: high → low" },
  { value: "amount-asc", label: "Amount: low → high" },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]["value"];

const DATE_RANGES = [
  { value: "all", label: "Any date" },
  { value: "today", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
] as const;

type DateRange = (typeof DATE_RANGES)[number]["value"];

/** Start of the range in the shop's time zone (Karachi, UTC+5, no daylight saving); null = no limit */
function rangeStart(range: DateRange): number | null {
  if (range === "all") return null;
  const PKT = 5 * 60 * 60 * 1000;
  const DAY = 24 * 60 * 60 * 1000;
  const todayStart = Math.floor((Date.now() + PKT) / DAY) * DAY - PKT;
  return range === "today" ? todayStart : todayStart - (Number(range) - 1) * DAY;
}

/** Statuses shown on the tracking timeline (linear flow) */
const TIMELINE: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

/** `useSearchParams` (`?giftWrap=pending` from the dashboard, `?order=` from emails) needs a Suspense boundary at build time. */
export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminCardListSkeleton label="Loading orders" rows={5} />}>
      <AdminOrdersContent />
    </Suspense>
  );
}

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  /** Set by the dashboard's "See all of these" (spec 062) */
  const [linkFilter] = useState(() => readOrderFilter(searchParams));
  const [statusFilter, setStatusFilter] = useState<string>(linkFilter.status ?? "all");
  /** Payment and method, asked of the server too, so a match older than the newest 100 orders is found */
  const [paymentFilter, setPaymentFilter] = useState<OrderFilterValues>({
    payment: linkFilter.payment,
    paymentMethod: linkFilter.paymentMethod,
  });
  const { payment, paymentMethod } = paymentFilter;
  /** How many orders the server has for this filter; the list holds at most 100 of them */
  const [totalOrders, setTotalOrders] = useState(0);
  /** The same for the status chosen, once the server has said */
  const [statusTotal, setStatusTotal] = useState<{ status: string; total: number } | null>(null);
  const requestId = useRef(0);
  /** Orders with a gift wrap still to do, loaded from the server so none is missed (spec 045 Phase 7b) */
  const [wrapPending, setWrapPending] = useState<Order[]>([]);
  /** Every order placed with gift wrap, wrapped or not — so finished ones can still be found */
  const [wrapAny, setWrapAny] = useState<Order[]>([]);
  /** none = all orders · pending = wrap still to do · done = all wrapped · any = every gift-wrapped order */
  const [wrapView, setWrapView] = useState<"none" | "pending" | "done" | "any">(
    searchParams.get("giftWrap") === "pending" ? "pending" : "none",
  );
  const wrapOnly = wrapView === "pending";
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortValue>("newest");
  const [dateRange, setDateRange] = useState<DateRange>("all");
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"details" | "tracking">("details");
  const [updating, setUpdating] = useState(false);
  /** True once a list has loaded: after that, a failed refresh keeps showing it */
  const [hasList, setHasList] = useState(false);
  /** Shown next to the refresh button so the admin can trust the list */
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  /** The order an email linked to; it is opened once, when it first loads */
  const linkedRef = linkedOrderRef(searchParams.get("order"));
  const openedLink = useRef<string | null>(null);

  const fetchOrders = useCallback(
    async (options?: { silent?: boolean }) => {
      const id = ++requestId.current;
      if (!options?.silent) setLoading(true);
      setError("");
      try {
        // The status buttons and the gift-wrap view filter this list in the browser; the wrap list is asked
        // of the server separately, so a pending wrap is never hidden by the page size.
        const [response, wraps, wrapsAll] = await Promise.all([
          answered(getAllOrders({ limit: 100, payment, paymentMethod }), LOAD_NO_ANSWER),
          answered(getAllOrders({ giftWrap: "pending", limit: 100 }), LOAD_NO_ANSWER),
          answered(getAllOrders({ giftWrap: "any", limit: 100 }), LOAD_NO_ANSWER),
        ]);
        if (id !== requestId.current) return; // the filter changed meanwhile: a newer answer is on its way
        if (response.success && response.data) {
          setTotalOrders(response.data.pagination.total);
          let list = response.data.orders;
          let linked = linkedRef ? findLinkedOrder(list, linkedRef) : undefined;
          // An order named in the address may be older than the newest ones the list holds
          if (linkedRef && !linked) {
            const one = await answered(getOrderById(linkedRef), LOAD_NO_ANSWER);
            if (one.success && one.data) {
              linked = one.data;
              list = [...list, one.data];
            }
          }
          setOrders(list);
          setHasList(true);
          if (linkedRef && openedLink.current !== linkedRef) {
            openedLink.current = linkedRef;
            setSearchQuery(linked ? (linked.displayNumber ?? linked.orderNumber) : linkedRef);
            setExpandedId(linked?.id ?? null);
          }
          if (wraps.success && wraps.data) setWrapPending(wraps.data.orders);
          if (wrapsAll.success && wrapsAll.data) setWrapAny(wrapsAll.data.orders);
          setLastUpdated(new Date());
        } else {
          // Whatever is already on screen stays: a refresh that fails must not take the list away
          setError(response.message || "Failed to load orders");
        }
      } catch (error) {
        console.error("Failed to fetch orders:", error);
        setError(thrownFields(error).message || "An error occurred while loading orders");
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [linkedRef, payment, paymentMethod],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    void fetchOrders();
  }, [fetchOrders]);

  /**
   * Status changes made in the payment-verification dashboard (or by another
   * admin) must reach this list without a manual reload — refetch when the
   * tab is focused again or brought back to the foreground.
   */
  useEffect(() => {
    const refetchIfStale = () => {
      if (document.visibilityState === "visible") void fetchOrders({ silent: true });
    };
    window.addEventListener("focus", refetchIfStale);
    document.addEventListener("visibilitychange", refetchIfStale);
    return () => {
      window.removeEventListener("focus", refetchIfStale);
      document.removeEventListener("visibilitychange", refetchIfStale);
    };
  }, [fetchOrders]);

  // The list holds the newest 100 orders. With more than that, a status is asked of the server as well and its
  // orders are added, so an older one is found; after every refresh too, which starts the list again.
  const moreOnServer = totalOrders > 100;
  useEffect(() => {
    if (statusFilter === "all" || !moreOnServer) return;
    let active = true;
    const status = statusFilter as OrderStatus;
    void answered(
      getAllOrders({ limit: 100, status, payment, paymentMethod }),
      LOAD_NO_ANSWER,
    ).then((res) => {
      if (!active || !res.success || !res.data) return;
      const { orders: found, pagination } = res.data;
      setStatusTotal({ status, total: pagination.total });
      setOrders((current) => {
        const known = new Set(current.map((o) => o.id));
        return [...current, ...found.filter((o) => !known.has(o.id))];
      });
    });
    return () => {
      active = false;
    };
  }, [statusFilter, moreOnServer, payment, paymentMethod, lastUpdated]);

  const statuses = [
    "all",
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "REFUNDED",
    "PAYMENT_REJECTED",
  ];

  // Filter orders by search query (Order number, ID, customer name, or email)
  const wrapDone = useMemo(() => wrapAny.filter((o) => wrapProgress(o) === "done"), [wrapAny]);
  const listed =
    wrapView === "pending"
      ? wrapPending
      : wrapView === "any"
        ? wrapAny
        : wrapView === "done"
          ? wrapDone
          : orders;
  const baseOrders = useMemo(
    () => listed.filter((order) => matchesOrderFilter(order, { payment, paymentMethod })),
    [listed, payment, paymentMethod],
  );
  const filteredOrders = useMemo(() => {
    let result =
      statusFilter === "all" ? baseOrders : baseOrders.filter((o) => o.status === statusFilter);
    const from = rangeStart(dateRange);
    if (from !== null)
      result = result.filter((order) => new Date(order.createdAt).getTime() >= from);
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter((order) => {
        const matchesId = order.id.toLowerCase().includes(query);
        const matchesNumber =
          order.displayNumber?.toLowerCase().includes(query) ||
          order.orderNumber?.toLowerCase().includes(query);
        const matchesName = order.user?.fullName?.toLowerCase().includes(query);
        const matchesEmail = order.user?.email?.toLowerCase().includes(query);
        // Guest orders have no account: match the name, email and phone typed at checkout too
        const matchesShippingName = order.shippingAddress?.fullName?.toLowerCase().includes(query);
        const matchesGuest =
          order.guestEmail?.toLowerCase().includes(query) || order.guestPhone?.includes(query);
        const matchesPhone = order.shippingAddress?.phoneNumber?.includes(query);
        return (
          matchesId ||
          matchesNumber ||
          matchesName ||
          matchesEmail ||
          matchesShippingName ||
          matchesGuest ||
          matchesPhone
        );
      });
    }

    const num = (v: string | number | undefined) => Number(v ?? 0);
    switch (sortBy) {
      case "newest":
        return [...result].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      case "oldest":
        return [...result].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
      case "amount-desc":
        return [...result].sort((a, b) => num(b.total) - num(a.total));
      case "amount-asc":
        return [...result].sort((a, b) => num(a.total) - num(b.total));
    }
  }, [baseOrders, statusFilter, searchQuery, sortBy, dateRange]);

  // Memoize status counts to avoid recalculating on every render
  const statusCounts = useMemo(() => {
    return {
      PENDING: baseOrders.filter((o) => o.status === "PENDING").length,
      CONFIRMED: baseOrders.filter((o) => o.status === "CONFIRMED").length,
      PROCESSING: baseOrders.filter((o) => o.status === "PROCESSING").length,
      SHIPPED: baseOrders.filter((o) => o.status === "SHIPPED").length,
      DELIVERED: baseOrders.filter((o) => o.status === "DELIVERED").length,
      CANCELLED: baseOrders.filter((o) => o.status === "CANCELLED").length,
      REFUNDED: baseOrders.filter((o) => o.status === "REFUNDED").length,
      PAYMENT_REJECTED: baseOrders.filter((o) => o.status === "PAYMENT_REJECTED").length,
    };
  }, [baseOrders]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl text-ibd-dark mb-1 sm:mb-2">
              Order Management
            </h1>
            <p className="font-body text-xs sm:text-sm text-gray-500">
              View and manage customer orders
            </p>
          </div>
          {/* Spec 051: enter an order taken on WhatsApp, Messenger, the phone or in the shop */}
          <Link
            href="/admin/orders/new"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-ibd-navy px-4 font-body text-sm font-bold text-white transition-colors hover:bg-ibd-dark"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New order
          </Link>
        </div>
      </div>

      {/* Gift wraps waiting — spec 045 Phase 7b */}
      {(wrapPending.length > 0 || wrapOnly) && !loading && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="font-body text-sm text-amber-900">
            <Gift className="mr-1.5 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
            {wrapPending.length > 0 ? (
              <>
                <strong>
                  {wrapPending.length} {wrapPending.length === 1 ? "order has" : "orders have"} gift
                  wraps pending
                </strong>
                {wrapOnly ? " — showing only these." : " — wrap them before they ship."}
              </>
            ) : (
              <strong>All gift wraps are done.</strong>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setWrapView((v) => (v === "pending" ? "none" : "pending"));
              setExpandedId(null);
            }}
            className="font-body min-h-11 shrink-0 rounded-xl bg-amber-700 px-4 text-sm font-bold text-white transition-colors hover:bg-amber-800 sm:min-h-10"
          >
            {wrapOnly ? "Show all orders" : "Show only these"}
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4 space-y-3">
        {/* Search + Sort row. Below the widest screens the search takes a row of its own: sharing one with the
            filters left it too narrow to read */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
          <div className="relative sm:basis-full xl:basis-0 xl:flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search orders"
              placeholder="Order #, name, phone, email"
              className="w-full px-4 py-2.5 pl-10 font-body text-sm rounded-xl border border-gray-200 focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 outline-none transition-all"
            />
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
              />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-gray-500 hover:text-gray-700"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          {wrapAny.length > 0 && (
            <select
              aria-label="Gift wrap"
              value={wrapView}
              onChange={(e) => {
                setWrapView(e.target.value as typeof wrapView);
                setExpandedId(null);
              }}
              className="px-3 py-2.5 rounded-xl font-body text-sm border border-gray-200 bg-white text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all shrink-0"
            >
              <option value="none">Gift wrap: any order</option>
              <option value="pending">To wrap ({wrapPending.length})</option>
              <option value="done">Wrapped ({wrapDone.length})</option>
              <option value="any">All gift-wrapped ({wrapAny.length})</option>
            </select>
          )}
          <select
            aria-label="Date range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRange)}
            className="px-3 py-2.5 rounded-xl font-body text-sm border border-gray-200 bg-white text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all shrink-0"
          >
            {DATE_RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort orders"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortValue)}
            className="px-3 py-2.5 rounded-xl font-body text-sm border border-gray-200 bg-white text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all shrink-0"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => void fetchOrders()}
            disabled={loading}
            title={`Refresh${lastUpdated ? ` — last updated ${lastUpdated.toLocaleTimeString("en-US", { timeStyle: "short" })}` : ""}`}
            aria-label="Refresh orders"
            className="px-3 py-2.5 rounded-xl font-body text-sm border border-gray-200 bg-white text-gray-600 hover:text-ibd-navy hover:border-ibd-navy/40 transition-all disabled:opacity-50 shrink-0 flex items-center gap-1.5"
          >
            <svg
              className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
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
            Refresh
          </button>
        </div>

        <OrderFilterSelects
          value={paymentFilter}
          onChange={(next) => {
            setPaymentFilter(next);
            setExpandedId(null);
          }}
          withStatus={false}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        />

        {/* Status Filters */}
        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              disabled={loading}
              className={`px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                statusFilter === status
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {status === "all" ? "All" : (STATUS_LABELS[status] ?? status)}
              {status !== "all" && (
                <span className="ml-1.5 opacity-70">
                  ({statusCounts[status as keyof typeof statusCounts] ?? 0})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {!loading && wrapView === "none" && moreOnServer && (
        <p role="status" className="font-body text-xs text-gray-600">
          {statusFilter === "all"
            ? `Showing the newest 100 of ${totalOrders} orders; the status counts are of the orders shown.`
            : statusTotal?.status === statusFilter
              ? `${statusTotal.total} ${STATUS_LABELS[statusFilter]?.toLowerCase()} ${statusTotal.total === 1 ? "order" : "orders"}${statusTotal.total > 100 ? "; showing the newest 100" : ""}.`
              : "Looking for older orders…"}
        </p>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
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
              <p className="font-body font-bold text-sm text-red-700">
                {hasList ? "Could not refresh the orders" : "Error Loading Orders"}
              </p>
              <p className="font-body text-xs sm:text-sm text-red-700 mt-0.5">{error}</p>
              {hasList && lastUpdated && (
                <p className="font-body text-xs text-red-700 mt-0.5">
                  Showing the list as it was at{" "}
                  {lastUpdated.toLocaleTimeString("en-US", { timeStyle: "short" })}.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Orders List with Accordion */}
      {loading ? (
        <AdminCardListSkeleton label="Loading orders" rows={5} />
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <p className="font-body text-sm text-gray-400">
            {error && !hasList
              ? "The orders could not be loaded."
              : searchQuery
                ? "No orders found matching your search."
                : wrapView === "pending"
                  ? "No gift wraps pending."
                  : wrapView !== "none"
                    ? "No gift-wrapped orders here."
                    : "No orders found."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
            >
              {/* Order Header */}
              <div className="p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  {/* Left: Order Info */}
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-body font-bold text-base text-ibd-dark">
                        {humanOrderNumber(order) || order.id.slice(0, 8)}
                      </h2>
                      <span
                        className={`inline-block font-body font-bold text-xs px-2.5 py-1 rounded-full border ${
                          STATUS_BADGE[order.status] ?? "bg-gray-50 text-gray-600 border-gray-200"
                        }`}
                      >
                        {STATUS_LABELS[order.status] ?? order.status}
                      </span>
                      <WrapBadge progress={wrapProgress(order)} />
                      {/* Manual order (spec 051): entered by staff, not placed on the website */}
                      {order.source === "MANUAL" && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-ibd-navy/20 bg-ibd-navy/5 px-2 py-0.5 font-body text-[11px] font-bold text-ibd-navy">
                          Manual · {manualChannelLabel(order.channel)}
                        </span>
                      )}
                      {/* Payment method chip (COD vs Bank Transfer + account) */}
                      {order.paymentMethod === "BANK_TRANSFER" ? (
                        <span className="inline-flex items-center gap-1 font-body text-[11px] font-bold text-ibd-navy bg-ibd-navy/5 border border-ibd-navy/20 px-2 py-0.5 rounded-full">
                          <svg
                            className="w-3 h-3"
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
                          Bank ·{" "}
                          {PAYMENT_ACCOUNT_LABELS[order.payment?.accountUsed ?? ""] ??
                            order.payment?.accountUsed ??
                            "—"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-body text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          COD
                        </span>
                      )}
                      {/* Payment status chip. Bank transfers show the verification
                          state (Verified / Rejected / Unverified); a COD order only
                          gets a chip once the cash is collected, so the list shows
                          at a glance which COD orders are settled. */}
                      {(order.paymentMethod === "BANK_TRANSFER"
                        ? order.paymentStatus
                        : order.paymentStatus === "PAID") && (
                        <span
                          className={`inline-block font-body text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                            order.paymentStatus === "PAID"
                              ? "text-green-700 bg-green-50 border-green-200"
                              : order.paymentStatus === "FAILED"
                                ? "text-red-700 bg-red-50 border-red-200"
                                : "text-gray-600 bg-gray-50 border-gray-200"
                          }`}
                        >
                          {order.paymentStatus === "PAID"
                            ? order.paymentMethod === "BANK_TRANSFER"
                              ? "Verified"
                              : "Payment Collected"
                            : order.paymentStatus === "FAILED"
                              ? "Rejected"
                              : "Unverified"}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-sm min-w-0">
                      <div className="min-w-0 truncate">
                        <span className="font-body text-gray-500">Customer: </span>
                        <span className="font-body font-bold text-ibd-dark">
                          {order.user?.fullName ?? order.shippingAddress?.fullName ?? "—"}
                        </span>
                      </div>
                      <div className="hidden sm:block text-gray-300">•</div>
                      <div className="min-w-0 truncate">
                        <span className="font-body text-gray-400">
                          {order.user?.email ??
                            order.guestEmail ??
                            (order.source === "MANUAL"
                              ? "Manual order — no email on file"
                              : "Guest order — no email on file")}
                        </span>
                      </div>
                      <div className="hidden sm:block text-gray-300">•</div>
                      <div className="shrink-0">
                        <span className="font-body text-gray-500">
                          {order.items.length} {order.items.length === 1 ? "item" : "items"}
                        </span>
                        <span className="font-body text-gray-300"> · </span>
                        <span
                          className="font-body text-gray-400"
                          title={new Date(order.createdAt).toLocaleString()}
                        >
                          {timeAgo(order.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Total + Action */}
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-body text-xs text-gray-500">Total</p>
                      <p className="font-heading text-xl text-ibd-navy">
                        {formatRs(Number(order.total))}
                      </p>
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
                      className="px-4 py-2 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors"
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
                        className={`flex-1 px-6 py-3 font-body font-bold text-sm transition-colors relative ${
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
                        className={`flex-1 px-6 py-3 font-body font-bold text-sm transition-colors relative ${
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
                          onWrapChanged={() => void fetchOrders({ silent: true })}
                          onCourierSaved={(updated) =>
                            setOrders((current) =>
                              current.map((o) => (o.id === updated.id ? updated : o)),
                            )
                          }
                          onStatusUpdate={async (newStatus, shipment) => {
                            setUpdating(true);
                            try {
                              const response = await updateOrderStatus(
                                order.id,
                                newStatus,
                                undefined,
                                shipment,
                              );
                              if (response.success) {
                                const updated = response.data;
                                setOrders((current) =>
                                  current.map((o) =>
                                    o.id === order.id
                                      ? {
                                          ...o,
                                          status: newStatus,
                                          shipment: updated?.shipment ?? o.shipment,
                                          trackingNumber:
                                            updated?.trackingNumber ?? o.trackingNumber,
                                        }
                                      : o,
                                  ),
                                );
                                toast.success(
                                  `Status updated to ${STATUS_LABELS[newStatus] ?? newStatus}`,
                                );
                              } else {
                                toast.error(response.message || "Could not update the status");
                              }
                            } catch (error) {
                              console.error("Failed to update order status:", error);
                              toast.error("Could not update the status");
                            } finally {
                              setUpdating(false);
                            }
                          }}
                          onSaveNote={async (value) => {
                            setUpdating(true);
                            try {
                              // The status endpoint persists `notes` → Order.adminNotes
                              const response = await updateOrderStatus(
                                order.id,
                                order.status,
                                value,
                              );
                              if (response.success) {
                                setOrders(
                                  orders.map((o) =>
                                    o.id === order.id ? { ...o, adminNotes: value } : o,
                                  ),
                                );
                                return { success: true };
                              }
                              return { success: false, message: response.message };
                            } catch (error) {
                              console.error("Failed to save admin note:", error);
                              return { success: false, message: "Could not save the note" };
                            } finally {
                              setUpdating(false);
                            }
                          }}
                          onPaymentStatusUpdate={(paymentStatus) => {
                            setOrders(
                              orders.map((o) =>
                                o.id === order.id
                                  ? {
                                      ...o,
                                      paymentStatus,
                                      // Mirror the backend stamp so the collected
                                      // date renders without waiting for a refetch
                                      paymentCollectedAt:
                                        paymentStatus === "PAID"
                                          ? (o.paymentCollectedAt ?? new Date().toISOString())
                                          : o.paymentCollectedAt,
                                    }
                                  : o,
                              ),
                            );
                          }}
                          onPaymentRejected={(reason) => {
                            // Local mirror of a successful rejection: the row moves
                            // to PAYMENT_REJECTED with the reason the admin chose,
                            // so both tables render it without a refetch.
                            setOrders(
                              orders.map((o) =>
                                o.id === order.id
                                  ? {
                                      ...o,
                                      status: "PAYMENT_REJECTED",
                                      paymentStatus: "FAILED",
                                      payment: o.payment
                                        ? { ...o.payment, rejectedReason: reason }
                                        : o.payment,
                                    }
                                  : o,
                              ),
                            );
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
                          {/* Status timeline (linear flow; terminal states shown separately) */}
                          {order.status === "CANCELLED" || order.status === "PAYMENT_REJECTED" ? (
                            <div className="p-4 bg-red-50 border border-red-100 rounded-xl">
                              <p className="font-body font-bold text-sm text-red-700">
                                {order.status === "CANCELLED"
                                  ? "Order Cancelled"
                                  : "Payment Rejected"}
                              </p>
                              <p className="font-body text-xs text-red-700 mt-0.5">
                                {order.cancelReason ??
                                  order.payment?.rejectedReason ??
                                  "No reason recorded."}
                              </p>
                            </div>
                          ) : (
                            <ol className="relative space-y-0">
                              {TIMELINE.map((status, index) => {
                                const currentIndex = TIMELINE.indexOf(order.status as OrderStatus);
                                const done = currentIndex >= index;
                                const current = currentIndex === index;
                                const isLast = index === TIMELINE.length - 1;
                                return (
                                  <li key={status} className="flex gap-4">
                                    {/* Rail */}
                                    <div className="flex flex-col items-center">
                                      <span
                                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                          done
                                            ? "bg-ibd-navy border-ibd-navy"
                                            : "bg-white border-gray-300"
                                        }`}
                                      >
                                        {done && (
                                          <svg
                                            className="w-3 h-3 text-white"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth={3}
                                            viewBox="0 0 24 24"
                                          >
                                            <path
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              d="M5 13l4 4L19 7"
                                            />
                                          </svg>
                                        )}
                                      </span>
                                      {!isLast && (
                                        <span
                                          className={`w-0.5 flex-1 min-h-8 ${
                                            currentIndex > index ? "bg-ibd-navy" : "bg-gray-200"
                                          }`}
                                        />
                                      )}
                                    </div>
                                    {/* Label */}
                                    <div className={isLast ? "pb-0" : "pb-5"}>
                                      <p
                                        className={`font-body font-bold text-sm ${
                                          current
                                            ? "text-ibd-navy"
                                            : done
                                              ? "text-ibd-dark"
                                              : "text-gray-400"
                                        }`}
                                      >
                                        {STATUS_LABELS[status]}
                                        {current && (
                                          <span className="ml-2 font-normal text-xs text-gray-400">
                                            (current)
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                  </li>
                                );
                              })}
                            </ol>
                          )}

                          {/* Tracking meta */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
                            <div className="bg-gray-50 rounded-xl p-3">
                              <p className="font-body text-xs text-gray-400">Estimated Delivery</p>
                              <p className="font-body font-bold text-sm text-ibd-dark">
                                {order.estimatedDelivery
                                  ? new Date(order.estimatedDelivery).toLocaleDateString("en-US", {
                                      dateStyle: "medium",
                                    })
                                  : "—"}
                              </p>
                            </div>
                            <div className="bg-gray-50 rounded-xl p-3">
                              <p className="font-body text-xs text-gray-400">Tracking Number</p>
                              <p className="font-body font-bold text-sm text-ibd-dark">
                                {order.trackingNumber || "—"}
                              </p>
                            </div>
                          </div>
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
            <p className="font-body text-xs text-gray-400 text-center">
              Showing {filteredOrders.length} of {orders.length} orders
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// Admin Order Details Tab Component
/** Copy the address, open it in Maps, message or call the customer — what packing and delivery need. */
function AddressActions({ order }: { order: Order }) {
  const a = order.shippingAddress;
  const phone = a?.phoneNumber || order.guestPhone || "";
  const text = [
    a?.fullName,
    a?.addressLine1,
    a?.addressLine2,
    [a?.city, a?.postalCode].filter(Boolean).join(" "),
    phone,
  ]
    .filter(Boolean)
    .join("\n");
  const mapsQuery = [a?.addressLine1, a?.addressLine2, a?.city, a?.country]
    .filter(Boolean)
    .join(", ");
  const cls =
    "inline-flex min-h-9 items-center rounded-lg border border-gray-300 bg-white px-3 font-body text-xs font-semibold text-ibd-dark hover:bg-gray-100";

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        className={cls}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            toast.success("Address copied");
          } catch {
            toast.error("Could not copy the address");
          }
        }}
      >
        Copy address
      </button>
      <a
        className={cls}
        target="_blank"
        rel="noopener noreferrer"
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
      >
        Open in Maps
      </a>
      {phone && (
        <>
          <a
            className={cls}
            target="_blank"
            rel="noopener noreferrer"
            href={customerWhatsAppUrl(
              phone,
              `Assalam o Alaikum ${a?.fullName ?? ""}, this is Iqbal Book Depot about your order ${order.displayNumber || order.orderNumber}.`,
            )}
          >
            WhatsApp customer
          </a>
          <a className={cls} href={`tel:${phone}`}>
            Call {phone}
          </a>
        </>
      )}
    </div>
  );
}

function AdminOrderDetailsTab({
  order,
  updating,
  onStatusUpdate,
  onCourierSaved,
  onSaveNote,
  onPaymentStatusUpdate,
  onPaymentRejected,
  onWrapChanged,
}: {
  order: Order;
  updating: boolean;
  onStatusUpdate: (status: OrderStatus, shipment?: ShipmentInput) => Promise<void>;
  /** A courier save returned the refreshed admin order; replace it in the list. */
  onCourierSaved: (order: Order) => void;
  /** Persists an admin note onto the order (backend `adminNotes` field) */
  onSaveNote: (note: string) => Promise<{ success: boolean; message?: string }>;
  /** Mirrors a manual payment-status change locally after a successful save */
  onPaymentStatusUpdate: (paymentStatus: "PAID" | "REFUNDED") => void;
  /** Mirrors a rejected bank-transfer payment (new status + reason) locally */
  onPaymentRejected: (reason: string) => void;
  /** A gift wrap was marked done / undone — the page refreshes its pending count */
  onWrapChanged: () => void;
}) {
  const { copied, copy } = useCopyToClipboard();
  const [selectedStatus, setSelectedStatus] = useState(order.status);
  // Spec 052 §1 — the SHIPPED step offers the same fields; leaving them blank ships without tracking.
  const [shippingFields, setShippingFields] = useState<CourierFormValues>(emptyCourierForm);
  const [shippingError, setShippingError] = useState<{
    field: keyof CourierFormValues;
    message: string;
  } | null>(null);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [note, setNote] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  // Wrapped state changed here, mirrored locally until the list is refetched (item id -> wrappedAt)
  const [wrappedOverride, setWrappedOverride] = useState<Record<string, string | null>>({});
  const [wrapBusy, setWrapBusy] = useState<string | null>(null);

  const toggleWrapped = async (itemId: string, wrapped: boolean) => {
    setWrapBusy(itemId);
    try {
      const res = await setOrderItemWrapped(order.id, itemId, wrapped);
      if (res.success && res.data) {
        setWrappedOverride((prev) => ({ ...prev, [itemId]: res.data!.wrappedAt }));
        toast.success(wrapped ? "Marked as wrapped" : "Marked as not wrapped");
        onWrapChanged();
      } else {
        toast.error(res.message || "Could not update gift wrap");
      }
    } catch {
      toast.error("Could not update gift wrap");
    } finally {
      setWrapBusy(null);
    }
  };
  const [confirmCollect, setConfirmCollect] = useState(false);

  /**
   * A bank transfer awaiting verification also offers PAYMENT_REJECTED. That chip
   * opens the reason dialog and submits through the verification endpoint — a
   * plain status change would skip the Payment record and the customer's
   * rejection email (spec 023/039 · TC-038/TC-039). Every other chip is a normal
   * selection.
   */
  const canRejectPayment = order.paymentMethod === "BANK_TRANSFER" && order.status === "PENDING";
  const statuses: OrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    ...(canRejectPayment ? (["PAYMENT_REJECTED"] as OrderStatus[]) : []),
  ];

  const copyOrderId = () =>
    copy(order.id, { onError: () => toast.error("Could not copy the order ID") });

  const handleUpdateStatus = async () => {
    if (selectedStatus === order.status) return;

    // Spec 055 §5 — optional on the SHIPPED step, but identical validation when supplied.
    let shipment: ShipmentInput | undefined;
    if (selectedStatus === "SHIPPED" && hasAnyCourierField(shippingFields)) {
      const checked = validateCourierFields(shippingFields);
      if (!checked.valid) {
        setShippingError({ field: checked.field, message: checked.message });
        return;
      }
      shipment = checked.value;
    }
    setShippingError(null);
    await onStatusUpdate(selectedStatus, shipment);
  };

  /**
   * Reject a bank-transfer payment with a reason. Deliberately routed through the
   * verification endpoint (not the status endpoint) so the reason is stored on
   * the Payment record — visible in both order tables — and the customer's
   * "Payment Rejected" email carries it (spec 039 · TC-038/TC-039).
   */
  const handleRejectPayment = async () => {
    const reason = rejectReason.trim();
    if (!reason) return;

    setRejecting(true);
    try {
      const response = await verifyOrderPayment(order.id, {
        approved: false,
        rejectionReason: reason,
      });

      if (response.success) {
        toast.success(
          `Payment rejected for ${humanOrderNumber(order) || order.id} — customer notified`,
        );
        setRejectOpen(false);
        setRejectReason("");
        onPaymentRejected(reason);
      } else {
        toast.error(response.message || "Could not reject the payment");
      }
    } catch (error) {
      console.error("Failed to reject payment:", error);
      toast.error("Could not reject the payment");
    } finally {
      setRejecting(false);
    }
  };

  const handleAddNote = async () => {
    const trimmed = note.trim();
    if (!trimmed) return;

    const response = await onSaveNote(trimmed);
    if (response.success) {
      toast.success("Note saved to this order");
      setNote("");
      setShowNoteInput(false);
    } else {
      toast.error(response.message || "Could not save the note");
    }
  };

  const handleMarkPaymentCollected = async () => {
    if (order.paymentStatus === "PAID") {
      toast.info("Payment is already marked as collected");
      setConfirmCollect(false);
      return;
    }

    try {
      const response = await updateOrderPaymentStatus(order.id, "PAID");
      if (response.success) {
        toast.success("Payment marked as collected");
        onPaymentStatusUpdate("PAID");
        setConfirmCollect(false);
      } else {
        toast.error(response.message || "Could not update the payment status");
      }
    } catch (error) {
      // The request itself failed (network, or the session ended): it may or may not have reached the server
      console.error("Failed to mark the payment as collected:", error);
      toast.error(
        "Could not update the payment status. Refresh to check the order, then try again.",
      );
    }
  };

  const summaryRows = orderSummaryRows(order, order.items);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="p-6 space-y-6 bg-white"
    >
      {/* Order ID with Copy Button */}
      <div className="flex items-center justify-between gap-3 p-4 bg-ibd-cream/30 rounded-xl">
        <div className="min-w-0">
          <p className="font-body text-xs text-gray-500">Order ID</p>
          <p className="font-body font-bold text-lg text-ibd-dark break-all">{order.id}</p>
        </div>
        <button
          onClick={copyOrderId}
          className="shrink-0 px-4 py-2 bg-white border border-gray-200 rounded-lg font-body text-sm text-ibd-navy hover:bg-gray-50 transition-colors"
        >
          {copied ? (
            <span className="flex items-center gap-2">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </span>
          ) : (
            <span className="flex items-center gap-2">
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
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              Copy ID
            </span>
          )}
        </button>
      </div>

      {/* Spec 052 §1 — courier details live in their own component */}
      <CourierPanel order={order} onSaved={onCourierSaved} />

      {/* Customer Contact Information - Clickable */}
      <div>
        <h4 className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
          Customer Information
        </h4>
        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center gap-3">
            <span className="font-body text-sm text-gray-500">Name:</span>
            <span className="font-body font-bold text-sm text-ibd-dark flex items-center gap-2">
              {order.user?.fullName || order.shippingAddress?.fullName || "N/A"}
              {!order.user && <GuestBadge />}
            </span>
          </div>
          <div className="flex justify-between items-center gap-3">
            <span className="font-body text-sm text-gray-500">Email:</span>
            <a
              href={`mailto:${order.user?.email || order.guestEmail || ""}`}
              className="font-body text-sm text-ibd-navy hover:underline truncate"
            >
              {order.user?.email || order.guestEmail || "N/A"}
            </a>
          </div>
          {(order.shippingAddress?.phoneNumber || order.guestPhone) && (
            <div className="flex justify-between items-center gap-3">
              <span className="font-body text-sm text-gray-500">Phone:</span>
              <a
                href={`tel:${order.shippingAddress?.phoneNumber || order.guestPhone}`}
                className="font-body text-sm text-ibd-navy hover:underline"
              >
                {order.shippingAddress?.phoneNumber || order.guestPhone}
              </a>
            </div>
          )}
          {!order.user && order.source === "MANUAL" ? (
            <p className="font-body text-[11px] text-gray-400 pt-1 border-t border-gray-200">
              Manual order — no account. The customer&apos;s address and phone above are what the
              shop recorded.
            </p>
          ) : (
            !order.user && (
              <p className="font-body text-[11px] text-gray-400 pt-1 border-t border-gray-200">
                Guest order — no account. Contact the customer by email or phone for any follow-up.
              </p>
            )
          )}
          {order.source === "MANUAL" && (
            <>
              <div className="flex justify-between items-center gap-3 border-t border-gray-200 pt-2">
                <span className="font-body text-sm text-gray-500">From:</span>
                <span className="font-body font-bold text-sm text-ibd-dark">
                  {manualChannelLabel(order.channel)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-3">
                <span className="font-body text-sm text-gray-500">Entered by:</span>
                <span className="font-body font-bold text-sm text-ibd-dark">
                  {order.createdByStaff?.fullName ?? "—"}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Order Timeline */}
      <div>
        <h4 className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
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

      {/* Order Items with Images */}
      <div>
        <h4 className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
          Order Items
        </h4>
        <div className="space-y-3">
          {groupOrderLines(order.items).map((entry, idx) => {
            if (entry.kind === "kit") {
              return <OrderKitBlock key={entry.groupId} group={entry} audience="admin" />;
            }
            const item = entry.item;
            return (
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
                      <svg
                        className="w-6 h-6 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  {orderItemProductHref(item) ? (
                    <Link
                      href={orderItemProductHref(item)!}
                      className="font-body font-bold text-sm text-ibd-dark hover:text-ibd-navy hover:underline"
                    >
                      {item.productName}
                    </Link>
                  ) : (
                    <span className="font-body font-bold text-sm text-ibd-dark">
                      {item.productName}
                    </span>
                  )}
                  {orderItemVariantLabel(item) && (
                    <p className="font-body text-xs text-ibd-navy mt-0.5">
                      {orderItemVariantLabel(item)}
                    </p>
                  )}
                  <p className="font-body text-xs text-gray-500 mt-1">
                    Qty: {item.quantity} × {formatRs(toAmount(item.unitPrice ?? item.price))}
                  </p>
                  <OrderLineDealNote item={item} />
                  {item.listUnitPrice != null &&
                    toAmount(item.listUnitPrice) !== toAmount(item.unitPrice ?? item.price) && (
                      <p className="font-body text-[11px] text-amber-700 mt-0.5">
                        Price changed for this order — catalogue{" "}
                        <span className="line-through">
                          {formatRs(toAmount(item.listUnitPrice))}
                        </span>
                      </p>
                    )}
                  <GiftWrapLine
                    audience="admin"
                    item={{
                      ...item,
                      wrappedAt:
                        item.id in wrappedOverride ? wrappedOverride[item.id] : item.wrappedAt,
                    }}
                  >
                    {order.status !== "CANCELLED" && (
                      <button
                        type="button"
                        disabled={wrapBusy === item.id}
                        onClick={() =>
                          toggleWrapped(
                            item.id,
                            !(item.id in wrappedOverride
                              ? wrappedOverride[item.id]
                              : item.wrappedAt),
                          )
                        }
                        className="mt-2 min-h-8 rounded-lg border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                      >
                        {(item.id in wrappedOverride ? wrappedOverride[item.id] : item.wrappedAt)
                          ? "Undo: not wrapped"
                          : "Mark as wrapped"}
                      </button>
                    )}
                  </GiftWrapLine>
                </div>
                <p className="font-body font-bold text-sm text-ibd-navy shrink-0">
                  {formatRs(item.totalPrice)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Price Breakdown */}
      <div className="border-t border-gray-200 pt-4">
        <OrderSummaryRowsView
          rows={summaryRows}
          skin="admin"
          shippingNote={
            order.listShippingCost != null &&
            toAmount(order.listShippingCost) !== toAmount(order.shippingCost) ? (
              <p className="text-right font-body text-[11px] text-amber-700">
                Fee changed for this order — method price{" "}
                {toAmount(order.listShippingCost) === 0
                  ? "was free"
                  : `was ${formatRs(toAmount(order.listShippingCost))}`}
                .
              </p>
            ) : null
          }
          discountNote={
            order.discountReason ? (
              <p className="text-right font-body text-[11px] text-gray-500">
                Reason: {order.discountReason}
              </p>
            ) : null
          }
        />
      </div>

      {/* Shipping Address */}
      <div>
        <h4 className="font-body font-bold text-xs uppercase tracking-widest text-gray-400 mb-3">
          Shipping Address
        </h4>
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="font-body font-bold text-sm text-ibd-dark mb-1">
            {order.shippingAddress?.fullName}
          </p>
          <p className="font-body text-sm text-gray-600">
            {order.shippingAddress?.addressLine1}
            {order.shippingAddress?.addressLine2 && `, ${order.shippingAddress.addressLine2}`}
          </p>
          <p className="font-body text-sm text-gray-600">
            {order.shippingAddress?.city}
            {order.shippingAddress?.state && `, ${order.shippingAddress.state}`}
            {order.shippingAddress?.postalCode && ` - ${order.shippingAddress.postalCode}`}
          </p>
          <p className="font-body text-sm text-gray-600">{order.shippingAddress?.country}</p>
          {regionLabel(order.shippingRegion) && (
            <p className="font-body text-xs text-gray-500 mt-1">
              Delivery charged for: {regionLabel(order.shippingRegion)}
            </p>
          )}
          <AddressActions order={order} />
        </div>
      </div>

      {/* Spec 074 §3: once the customer has the order. Keyed, so another order never shows this one's link */}
      {order.status === "DELIVERED" && <OrderReviewLink key={order.id} order={order} />}

      {/* Payment Method — rendered per actual method (COD / Bank Transfer) */}
      {order.paymentMethod === "BANK_TRANSFER" ? (
        <div className="p-4 bg-ibd-navy/5 border border-ibd-navy/20 rounded-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <svg
                className="w-5 h-5 text-ibd-navy shrink-0 mt-0.5"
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
              <div className="min-w-0">
                <p className="font-body font-bold text-sm text-ibd-dark">
                  Bank Transfer —{" "}
                  {PAYMENT_ACCOUNT_LABELS[order.payment?.accountUsed ?? ""] ??
                    order.payment?.accountUsed ??
                    "Unknown account"}
                </p>
                <p className="font-body text-xs text-gray-600 mt-0.5">
                  Payment{" "}
                  {order.paymentStatus === "PAID"
                    ? "verified"
                    : order.paymentStatus === "FAILED"
                      ? "rejected"
                      : "awaiting verification"}
                  {order.payment?.paidAt &&
                    ` on ${new Date(order.payment.paidAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`}
                </p>
                {order.payment?.rejectedReason && (
                  <p className="font-body text-xs text-red-700 mt-1.5 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5">
                    <span className="font-bold">Rejection reason: </span>
                    {order.payment.rejectedReason}
                  </p>
                )}
              </div>
            </div>
            {order.paymentStatus !== "PAID" && (
              <Link
                href="/admin/payment-verification"
                className="shrink-0 px-3 py-2 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-dark transition-colors whitespace-nowrap"
              >
                Verify Payment
              </Link>
            )}
          </div>
        </div>
      ) : order.paymentStatus === "PAID" ? (
        /* Collected COD — the "collect on delivery" notice must not linger */
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-green-700 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="font-body font-bold text-sm text-green-700">Cash on Delivery (COD)</p>
              <p className="font-body text-xs text-green-700 mt-0.5">
                Payment collected
                {order.paymentCollectedAt
                  ? ` on ${new Date(order.paymentCollectedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`
                  : ""}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="font-body font-bold text-sm text-amber-900">Cash on Delivery (COD)</p>
              <p className="font-body text-xs text-amber-700 mt-0.5">
                Payment will be collected upon delivery
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Admin Actions */}
      <div className="space-y-4 pt-4 border-t border-gray-200">
        <h4 className="font-body font-bold text-xs uppercase tracking-widest text-gray-400">
          Admin Actions
        </h4>

        {/* Update Status */}
        <div>
          <p className="font-body text-sm text-gray-600 mb-2">Update Order Status:</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {statuses.map((status) => (
              <button
                key={status}
                onClick={() => {
                  // Rejecting is an action, not a selection — open the reason dialog
                  if (status === "PAYMENT_REJECTED") {
                    setRejectOpen(true);
                    return;
                  }
                  setSelectedStatus(status);
                }}
                disabled={updating || rejecting}
                className={`px-3 py-1.5 rounded-lg font-body font-bold text-xs transition-all disabled:opacity-50 ${
                  selectedStatus === status
                    ? status === "DELIVERED"
                      ? "bg-green-500 text-white"
                      : status === "CANCELLED"
                        ? "bg-red-500 text-white"
                        : status === "SHIPPED"
                          ? "bg-blue-500 text-white"
                          : "bg-amber-500 text-white"
                    : status === "PAYMENT_REJECTED"
                      ? "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                      : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          {selectedStatus === "SHIPPED" && (
            <div className="mb-3 space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-3">
              <div>
                <p className="font-body font-bold text-xs uppercase tracking-widest text-blue-700">
                  Courier details
                </p>
                <p className="font-body text-xs text-gray-600 mt-1">
                  Leave all three blank to ship without tracking. Otherwise the courier name and
                  tracking number are required and are saved with this status change.
                </p>
              </div>
              <CourierFields
                values={shippingFields}
                onChange={(next) => {
                  setShippingFields(next);
                  setShippingError(null);
                }}
                idPrefix={`ship-status-${order.id}`}
                disabled={updating}
                error={shippingError}
              />
            </div>
          )}
          {rejectOpen ? (
            <div className="p-3 bg-red-50/60 border border-red-200 rounded-xl space-y-3">
              <div>
                <p className="font-body font-bold text-xs uppercase tracking-widest text-red-700">
                  Reject Payment
                </p>
                <p className="font-body text-xs text-gray-600 mt-1">
                  {order.source === "MANUAL"
                    ? "The customer is emailed this reason. A manual order has no receipt to re-upload, so it just stays unpaid."
                    : "The customer is emailed this reason with a link to upload a new receipt."}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {REJECT_QUICK_REASONS.map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => setRejectReason(quick)}
                    disabled={rejecting}
                    className={`px-3 py-1.5 rounded-full font-body text-xs font-bold border transition-all disabled:opacity-50 ${
                      rejectReason === quick
                        ? "bg-ibd-navy text-white border-ibd-navy"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {quick}
                  </button>
                ))}
              </div>

              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Reason (or write a custom one)…"
                disabled={rejecting}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 font-body text-sm text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all resize-none disabled:opacity-50"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRejectOpen(false);
                    setRejectReason("");
                  }}
                  disabled={rejecting}
                  className="flex-1 px-4 py-2 bg-white border border-gray-300 text-gray-700 font-body font-bold text-sm rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRejectPayment}
                  disabled={rejecting || rejectReason.trim().length === 0}
                  className={`flex-1 px-4 py-2 font-body font-bold text-sm rounded-lg transition-colors ${
                    rejectReason.trim().length > 0 && !rejecting
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                  }`}
                >
                  {rejecting ? "Rejecting..." : "Reject Payment"}
                </button>
              </div>
            </div>
          ) : (
            selectedStatus !== order.status && (
              <button
                onClick={handleUpdateStatus}
                disabled={updating}
                className="w-full bg-ibd-navy text-white font-body font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50"
              >
                {updating ? "Updating..." : "Update Status"}
              </button>
            )
          )}
        </div>

        {/* Add Note */}
        <div>
          {!showNoteInput ? (
            <div className="space-y-2">
              {order.adminNotes && (
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
                  <p className="font-body font-bold text-xs uppercase tracking-widest text-amber-700 mb-1">
                    Admin Note
                  </p>
                  <p className="font-body text-sm text-ibd-dark whitespace-pre-wrap">
                    {order.adminNotes}
                  </p>
                </div>
              )}
              <button
                onClick={() => {
                  setNote(order.adminNotes ?? "");
                  setShowNoteInput(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 rounded-xl font-body font-bold text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                {order.adminNotes ? "Edit Note" : "Add Note"}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Enter admin note about this order..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl font-body text-sm focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 outline-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddNote}
                  disabled={!note.trim()}
                  className="flex-1 px-4 py-2 bg-ibd-navy text-white font-body font-bold text-sm rounded-lg hover:bg-ibd-dark transition-colors disabled:opacity-50"
                >
                  Save Note
                </button>
                <button
                  onClick={() => {
                    setShowNoteInput(false);
                    setNote("");
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 font-body font-bold text-sm rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mark as Paid (COD orders only — bank transfers verify via the dashboard).
            Neutral while uncollected so it never reads as already done; becomes a
            green state indicator once the cash has been collected. */}
        {order.paymentMethod === "COD" && (
          <button
            onClick={() => setConfirmCollect(true)}
            disabled={updating || order.paymentStatus === "PAID"}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-body font-bold text-sm transition-colors disabled:cursor-not-allowed ${
              order.paymentStatus === "PAID"
                ? "bg-green-50 border border-green-200 text-green-700 disabled:opacity-100"
                : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            }`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              {order.paymentStatus === "PAID" ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              )}
            </svg>
            {order.paymentStatus === "PAID" ? "Payment Collected" : "Mark Payment Collected"}
          </button>
        )}

        {/* Collect confirmation — shared modal (replaced window.confirm) */}
        <ConfirmDialog
          open={confirmCollect}
          title="Mark Payment Collected"
          message={`Mark the payment for order ${humanOrderNumber(order) || order.id} as collected? This records the cash payment as received.`}
          confirmLabel="Mark Collected"
          tone="green"
          busy={updating}
          onConfirm={handleMarkPaymentCollected}
          onCancel={() => setConfirmCollect(false)}
        />
      </div>
    </motion.div>
  );
}
