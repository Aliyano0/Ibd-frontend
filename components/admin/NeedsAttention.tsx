import Link from "next/link";
import { canOpenAdminPath, type AppRole } from "@/lib/adminAccess";
import type { DashboardOverview } from "@/types/api";

/** The dashboard's list of work that is waiting (spec 045 Phase 6 §8.2) */
export default function NeedsAttention({
  attention,
  role,
}: {
  attention: DashboardOverview["attention"];
  role: AppRole;
}) {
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
    // Only work this person can do: a moderator cannot open the reviews page
  ].filter((r) => r.count > 0 && canOpenAdminPath(role, r.href.split("?")[0]));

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
