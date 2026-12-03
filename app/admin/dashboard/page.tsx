"use client";

import { Skeleton, SkeletonCard, SkeletonRegion, StatGridSkeleton } from "@/components/ui/skeleton";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { getDashboardOverview } from "@/app/actions/admin";
import { formatRs } from "@/lib/shipping";
import { humanOrderNumber } from "@/lib/orderNumber";
import { STATUS_BADGE, STATUS_LABELS } from "@/lib/orderStatus";
import type { DashboardOverview } from "@/types/api";

export const dynamic = "force-dynamic";

/**
 * Admin dashboard (spec 045 Phase 6 §8.2). Order of the page is the order of importance to the owner:
 * what needs doing now → today → trend → latest orders → stock and best sellers.
 * Calm palette (navy / clay / sage); one colour for "do this" (clay), one for "good" (sage).
 */
export default function AdminDashboardPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const [days, setDays] = useState<7 | 30>(7);
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (range: 7 | 30) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getDashboardOverview(range);
      if (res.success && res.data) setData(res.data);
      else setError(res.message || "Could not load the dashboard");
    } catch {
      setError("Could not load the dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount and for a new period; the loading flag belongs to the request
    void load(days);
  }, [load, days]);

  if (!data && loading) return <DashboardSkeleton />;

  if (!data) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-xl text-ibd-dark">Dashboard</h1>
        <p role="alert" className="font-body mt-3 text-sm text-gray-600">
          {error ?? "Could not load the dashboard"}
        </p>
        <button
          type="button"
          onClick={() => void load(days)}
          className="font-body mt-4 min-h-11 rounded-xl bg-ibd-navy px-5 text-sm font-bold text-white hover:bg-ibd-dark"
        >
          Try again
        </button>
      </div>
    );
  }

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Karachi",
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="font-heading text-2xl text-ibd-dark sm:text-3xl">Dashboard</h1>
        <p className="font-body mt-1 text-sm text-gray-600">{today}</p>
      </div>

      <NeedsAttention attention={data.attention} />

      <section aria-labelledby="today-heading">
        <h2 id="today-heading" className="sr-only">
          Today
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Orders today"
            value={String(data.today.orders)}
            note={`Yesterday: ${data.today.yesterdayOrders}`}
          />
          <StatCard
            label="Sales today"
            value={formatRs(data.today.revenue)}
            note={`Yesterday: ${formatRs(data.today.yesterdayRevenue)}`}
          />
          <StatCard
            label="Registered accounts"
            value={String(data.customers.registeredAccounts)}
            note="Customers who made an account"
          />
          <StatCard
            label="Guest orders (30 days)"
            value={String(data.customers.guestOrdersLast30Days)}
            note="Ordered without an account"
          />
        </div>
      </section>

      <TrendChart trend={data.trend} days={days} onDaysChange={setDays} busy={loading} />

      <div className="grid gap-5 lg:grid-cols-2 sm:gap-6">
        <RecentOrders orders={data.recentOrders} />
        <div className="space-y-5 sm:space-y-6">
          <LowStock products={data.lowStockProducts} />
          <TopProducts products={data.topProducts} />
        </div>
      </div>

      <section
        aria-labelledby="actions-heading"
        className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2
          id="actions-heading"
          className="font-body mb-3 text-sm font-bold uppercase tracking-widest text-ibd-dark"
        >
          Quick actions
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
          <ActionLink href="/admin/orders" primary>
            View orders
          </ActionLink>
          <ActionLink href="/admin/payment-verification" primary>
            Verify payments
          </ActionLink>
          {isAdmin && <ActionLink href="/admin/products/new">Add a product</ActionLink>}
          <ActionLink href="/admin/products">
            {isAdmin ? "Manage products" : "View products"}
          </ActionLink>
        </div>
      </section>
    </div>
  );
}

// ─── Needs attention ──────────────────────────────────────────────────

function NeedsAttention({ attention }: { attention: DashboardOverview["attention"] }) {
  const rows = [
    {
      count: attention.receiptsToVerify,
      label: "Bank-transfer receipts to verify",
      href: "/admin/payment-verification",
      cta: "Verify",
    },
    {
      count: attention.newOrders,
      label: "Confirmed orders waiting to be packed",
      href: "/admin/orders",
      cta: "Open orders",
    },
    {
      count: attention.giftWrapsToDo,
      label: "Orders with gift wrap still to do",
      href: "/admin/orders?giftWrap=pending",
      cta: "Wrap them",
    },
    {
      count: attention.reviewsPending ?? 0,
      label: "Reviews waiting for approval",
      href: "/admin/reviews",
      cta: "Moderate",
    },
    {
      count: attention.outOfStock,
      label: "Products out of stock",
      href: "/admin/products",
      cta: "View products",
    },
    {
      count: attention.lowStock,
      label: "Products running low",
      href: "/admin/products",
      cta: "View products",
    },
  ].filter((r) => r.count > 0);

  return (
    <section
      aria-labelledby="attention-heading"
      className="rounded-2xl border border-ibd-clay/30 bg-ibd-clay-soft p-4 sm:p-6"
    >
      <h2
        id="attention-heading"
        className="font-body mb-3 text-sm font-bold uppercase tracking-widest text-ibd-clay-dark"
      >
        Needs your attention
      </h2>
      {rows.length === 0 ? (
        <p className="font-body text-sm text-ibd-dark">
          Nothing needs your attention right now. 🎉
        </p>
      ) : (
        <ul className="divide-y divide-ibd-clay/20">
          {rows.map((row) => (
            <li key={row.label}>
              <Link
                href={row.href}
                className="flex min-h-12 items-center gap-3 py-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy"
              >
                <span className="font-heading w-10 shrink-0 text-center text-2xl text-ibd-clay-dark">
                  {row.count}
                </span>
                <span className="font-body min-w-0 flex-1 text-sm text-ibd-dark">{row.label}</span>
                <span className="font-body shrink-0 text-xs font-bold text-ibd-clay-dark">
                  {row.cta} →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <p className="font-heading text-2xl text-ibd-navy sm:text-3xl">{value}</p>
      <p className="font-body mt-1 text-xs font-bold uppercase tracking-widest text-gray-600">
        {label}
      </p>
      <p className="font-body mt-1 text-xs text-gray-600">{note}</p>
    </div>
  );
}

// ─── Trend chart (plain SVG, no library) ──────────────────────────────

function TrendChart({
  trend,
  days,
  onDaysChange,
  busy,
}: {
  trend: DashboardOverview["trend"];
  days: 7 | 30;
  onDaysChange: (d: 7 | 30) => void;
  busy: boolean;
}) {
  const W = 600;
  const H = 160;
  const PAD = { top: 12, bottom: 4, left: 6, right: 6 };
  const max = Math.max(...trend.map((d) => d.revenue), 0);
  const total = trend.reduce((s, d) => s + d.revenue, 0);
  const orders = trend.reduce((s, d) => s + d.orders, 0);
  const slot = (W - PAD.left - PAD.right) / trend.length;
  const barW = Math.max(slot * 0.62, 3);
  const shortDate = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });

  return (
    <section
      aria-labelledby="trend-heading"
      className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="trend-heading"
            className="font-body text-sm font-bold uppercase tracking-widest text-ibd-dark"
          >
            Sales, last {days} days
          </h2>
          <p className="font-body mt-1 text-sm text-gray-600">
            {formatRs(total)} from {orders} {orders === 1 ? "order" : "orders"}
          </p>
        </div>
        <div role="group" aria-label="Time range" className="flex gap-1">
          {([7, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={days === d}
              disabled={busy}
              onClick={() => onDaysChange(d)}
              className={`font-body min-h-11 rounded-xl px-4 text-sm font-bold disabled:opacity-60 ${
                days === d
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      {max === 0 ? (
        <p className="font-body rounded-xl bg-ibd-cream p-6 text-center text-sm text-gray-600">
          No sales in the last {days} days yet.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Bar chart of daily sales for the last ${days} days. Best day ${formatRs(max)}.`}
          >
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={H - PAD.bottom}
              y2={H - PAD.bottom}
              stroke="#e5e7eb"
            />
            {trend.map((d, i) => {
              const h = max > 0 ? ((H - PAD.top - PAD.bottom) * d.revenue) / max : 0;
              const x = PAD.left + i * slot + (slot - barW) / 2;
              return (
                <rect
                  key={d.date}
                  x={x}
                  y={H - PAD.bottom - h}
                  width={barW}
                  height={Math.max(h, d.revenue > 0 ? 2 : 0)}
                  rx={2}
                  fill="#2d3473"
                >
                  <title>{`${shortDate(d.date)}: ${formatRs(d.revenue)} from ${d.orders} ${d.orders === 1 ? "order" : "orders"}`}</title>
                </rect>
              );
            })}
          </svg>
          <div
            className="font-body mt-1 flex justify-between gap-2 text-xs text-gray-600"
            aria-hidden="true"
          >
            <span>{shortDate(trend[0]!.date)}</span>
            <span>Best day {formatRs(max)}</span>
            <span>{shortDate(trend[trend.length - 1]!.date)}</span>
          </div>
          {/* The same numbers for screen readers */}
          <table className="sr-only">
            <caption>Daily sales</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Orders</th>
                <th scope="col">Sales</th>
              </tr>
            </thead>
            <tbody>
              {trend.map((d) => (
                <tr key={d.date}>
                  <td>{shortDate(d.date)}</td>
                  <td>{d.orders}</td>
                  <td>{formatRs(d.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

// ─── Lists ────────────────────────────────────────────────────────────

function Panel({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={id} className="font-body text-sm font-bold uppercase tracking-widest text-ibd-dark">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function RecentOrders({ orders }: { orders: DashboardOverview["recentOrders"] }) {
  return (
    <Panel
      id="recent-heading"
      title="Latest orders"
      action={
        <Link
          href="/admin/orders"
          className="font-body inline-flex min-h-8 items-center text-xs font-bold text-ibd-navy hover:underline"
        >
          All orders →
        </Link>
      }
    >
      {orders.length === 0 ? (
        <p className="font-body text-sm text-gray-600">No orders yet.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href="/admin/orders"
                className="flex items-center gap-3 py-3 hover:bg-ibd-cream focus-visible:outline-2 focus-visible:outline-ibd-navy sm:-mx-2 sm:px-2 sm:rounded-lg"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-body truncate text-sm font-bold text-ibd-dark">
                    {humanOrderNumber(o)}{" "}
                    <span className="font-normal text-gray-600">· {o.customerName}</span>
                  </p>
                  <p className="font-body text-xs text-gray-600">
                    {o.itemCount} {o.itemCount === 1 ? "item" : "items"} ·{" "}
                    {new Date(o.createdAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                      timeZone: "Asia/Karachi",
                    })}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-body text-sm font-bold text-ibd-navy">{formatRs(o.total)}</p>
                  <span
                    className={`font-body inline-block rounded-full border px-2 py-0.5 text-xs font-bold ${STATUS_BADGE[o.status] ?? "bg-gray-50 text-gray-700 border-gray-200"}`}
                  >
                    {STATUS_LABELS[o.status] ?? o.status}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function LowStock({ products }: { products: DashboardOverview["lowStockProducts"] }) {
  return (
    <Panel
      id="lowstock-heading"
      title="Running low"
      action={
        <Link
          href="/admin/products"
          className="font-body inline-flex min-h-8 items-center text-xs font-bold text-ibd-navy hover:underline"
        >
          Products →
        </Link>
      }
    >
      {products.length === 0 ? (
        <p className="font-body text-sm text-ibd-sage">Every product is well stocked. ✓</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {products.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
              <Link
                href={`/admin/products/${p.id}`}
                className="font-body min-w-0 flex-1 truncate text-sm text-ibd-dark hover:underline"
              >
                {p.name}
              </Link>
              <span
                className={`font-body shrink-0 text-sm font-bold ${p.stockQuantity <= 0 ? "text-ibd-clay-dark" : "text-ibd-amber"}`}
              >
                {p.stockQuantity <= 0 ? "Out of stock" : `${p.stockQuantity} left`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function TopProducts({ products }: { products: DashboardOverview["topProducts"] }) {
  return (
    <Panel id="top-heading" title="Best sellers, last 30 days">
      {products.length === 0 ? (
        <p className="font-body text-sm text-gray-600">No sales in the last 30 days yet.</p>
      ) : (
        <ol className="divide-y divide-gray-100">
          {products.map((p, i) => (
            <li key={p.productId} className="flex items-center gap-3 py-2.5">
              <span className="font-heading w-5 shrink-0 text-center text-base text-gray-500">
                {i + 1}
              </span>
              <span className="font-body min-w-0 flex-1 truncate text-sm text-ibd-dark">
                {p.name}
              </span>
              <span className="font-body shrink-0 text-sm font-bold text-ibd-sage">
                {p.quantity} sold
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function ActionLink({
  href,
  primary,
  children,
}: {
  href: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`font-body flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-bold transition-colors ${
        primary
          ? "bg-ibd-navy text-white hover:bg-ibd-dark"
          : "border-2 border-ibd-navy text-ibd-navy hover:bg-ibd-navy hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <SkeletonRegion label="Loading the dashboard" className="space-y-5 sm:space-y-6">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-40 rounded-2xl bg-ibd-clay-soft" />
      <StatGridSkeleton />
      <SkeletonCard className="h-56 shadow-none" />
    </SkeletonRegion>
  );
}
