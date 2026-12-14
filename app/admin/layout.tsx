"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { logoutUser } from "@/app/actions/auth";
import { getDashboardOverview } from "@/app/actions/admin";
import { canOpenAdminPath } from "@/lib/adminAccess";

/**
 * Admin shell (spec 045 Phase 6): its own slim top bar and navigation — the shop's promo bar, header, category bar,
 * footer and WhatsApp button are not rendered inside /admin (see components/HideOnAdmin.tsx).
 * A moderator sees only the pages their rights cover (lib/adminAccess.ts); the backend enforces the same.
 */
const NAV_ITEMS = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  },
  {
    href: "/admin/orders",
    label: "Orders",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
  },
  {
    href: "/admin/payment-verification",
    label: "Payment verification",
    icon: "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z",
  },
  {
    href: "/admin/reports",
    label: "Reports",
    icon: "M9 19v-6m4 6V9m4 10V5M5 19v-2M3 21h18",
  },
  {
    href: "/admin/reviews",
    label: "Reviews",
    icon: "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  },
  {
    href: "/admin/products",
    label: "Products",
    icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  },
  {
    href: "/admin/brands",
    label: "Brands",
    icon: "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z",
  },
  {
    href: "/admin/promo-codes",
    label: "Promo codes",
    icon: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z",
  },
  {
    href: "/admin/deals",
    label: "Deals",
    icon: "M13 10V3L4 14h7v7l9-11h-7z",
  },
  {
    href: "/admin/shipping-methods",
    label: "Shipping",
    icon: "M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4",
  },
  {
    href: "/admin/users",
    label: "Users",
    icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  },
  { href: "/admin/features", label: "Features", icon: "M5 13l4 4L19 7" },
];

function NavLinks({
  items,
  pathname,
  reviewsPending,
  onNavigate,
}: {
  items: typeof NAV_ITEMS;
  pathname: string;
  reviewsPending: number;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-4 font-body text-sm font-semibold transition-colors ${
                active
                  ? "bg-ibd-navy text-white"
                  : "text-gray-700 hover:bg-ibd-cream hover:text-ibd-dark"
              }`}
            >
              <svg
                className="h-5 w-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
              </svg>
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.href === "/admin/reviews" && reviewsPending > 0 && (
                <span
                  aria-label={`${reviewsPending} reviews waiting`}
                  className="shrink-0 rounded-full bg-amber-500 px-2 py-0.5 font-body text-xs font-bold text-white"
                >
                  {reviewsPending}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reviewsPending, setReviewsPending] = useState(0);

  // Spec 053 §4 — the menu shows how many reviews are waiting (admins only, like the nav entry).
  useEffect(() => {
    let active = true;
    getDashboardOverview()
      .then((response) => {
        if (active && response.success && response.data) {
          setReviewsPending(response.data.attention.reviewsPending ?? 0);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const role = session?.user?.role;
  const roleLabel = role === "MODERATOR" ? "Moderator" : "Admin";
  const navItems = NAV_ITEMS.filter((item) => canOpenAdminPath(role, item.href));

  // Close the drawer when the page changes (adjusted during render), and on Escape
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutUser();
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-ibd-cream">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-ibd-navy text-white">
        <div className="mx-auto flex h-14 max-w-350 items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/10 lg:hidden"
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link
            href="/admin/dashboard"
            className="hidden items-center gap-2 whitespace-nowrap rounded-lg py-1 font-heading text-base sm:flex sm:text-lg"
          >
            Iqbal Book Depot
          </Link>
          <span className="rounded-full bg-amber-400 px-2.5 py-0.5 font-body text-xs font-bold text-amber-900">
            {roleLabel}
          </span>

          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 font-body text-sm font-semibold hover:bg-white/10 sm:px-3"
            >
              View store
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M9 7h8v8" />
              </svg>
              <span className="sr-only">(opens in a new tab)</span>
            </Link>
            {session?.user && (
              <p
                className="hidden max-w-48 truncate font-body text-sm text-white/80 md:block"
                title={session.user.email ?? undefined}
              >
                {session.user.name || session.user.email}
              </p>
            )}
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-2 font-body text-sm font-semibold hover:bg-white/10 disabled:opacity-50 sm:px-3"
            >
              {loggingOut ? "Logging out…" : "Log out"}
            </button>
          </div>
        </div>
      </header>

      {/* Phone drawer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              aria-hidden="true"
            />
            <motion.nav
              aria-label="Admin"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed bottom-0 left-0 top-0 z-50 w-72 max-w-[85vw] overflow-y-auto bg-white p-3 shadow-xl lg:hidden"
            >
              <div className="mb-2 flex items-center justify-between px-2 py-1">
                <p className="font-heading text-lg text-ibd-dark">Menu</p>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
                  aria-label="Close menu"
                >
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <NavLinks
                items={navItems}
                pathname={pathname}
                reviewsPending={reviewsPending}
                onNavigate={() => setMenuOpen(false)}
              />
            </motion.nav>
          </>
        )}
      </AnimatePresence>

      <div className="mx-auto flex max-w-350 gap-6 px-3 py-5 sm:px-6 sm:py-8">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav
            aria-label="Admin"
            className="sticky top-20 rounded-2xl border border-gray-100 bg-white p-2 shadow-sm"
          >
            <NavLinks items={navItems} pathname={pathname} reviewsPending={reviewsPending} />
          </nav>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
