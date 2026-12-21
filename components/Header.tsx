"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useState, Suspense, useEffect } from "react";
import { formatRs } from "@/lib/shipping";
import Link from "@/components/HoverPrefetchLink";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import type { NavLink } from "@/types";
import { getCategoryTreeView } from "@/app/actions/products";
import type { Category } from "@/types/api";
import Image from "next/image";
import { usePricedCartSubtotal } from "@/hooks/usePricedCartSubtotal";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useCartStore } from "@/store/useCartStore";
import CategoryBarScroller from "./header/CategoryBarScroller";
import WhatsAppFloat from "./WhatsAppFloat";
import { isFocusPage } from "./HideOnFocusPages";

const ICON_BTN = "flex min-h-11 min-w-11 items-center justify-center";

// Dynamic imports for non-critical components
const SearchModal = dynamic(() => import("./header/SearchModal"), { ssr: false });
const MobileMenu = dynamic(() => import("./header/MobileMenu"), { ssr: false });
const CategoryBar = dynamic(() => import("./header/CategoryBar"));

const NAV_LINKS: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
  { label: "About us", href: "/about" },
];

/** "Kits" sits after Products, and only while a kit is on offer (spec 054 FE 5b): a link to an empty page looks broken. */
const KITS_LINK: NavLink = { label: "Kits", href: "/kits" };

/** Top-level categories for the bar: active ones only, in the order the owner set in admin (displayOrder). */
function parentCategories(tree: Category[]): Category[] {
  return tree
    .filter((c) => c.isActive)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
}

interface HeaderProps {
  /**
   * The category tree, loaded with the page on the server (spec 047). When present the browser does
   * not fetch it again; `undefined` means the server could not load it, so the browser tries.
   */
  initialCategories?: Category[];
  /** A kit is live right now (read on the server from the cached kit list); shows the Kits link */
  hasKits?: boolean;
}

export default function Header({ initialCategories, hasKits = false }: HeaderProps = {}) {
  const navLinks = hasKits
    ? [...NAV_LINKS.slice(0, 2), KITS_LINK, ...NAV_LINKS.slice(2)]
    : NAV_LINKS;
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>(() =>
    initialCategories ? parentCategories(initialCategories) : [],
  );
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const totalCartItems = useCartStore((state) => state.totalItems());
  // The server's price for the goods (spec 054 FE 4b), the same figure the cart page shows. The total is only
  // visible from the `lg` width up (see the cart link below), so a phone does not ask the server for it.
  const cartTotalVisible = useMediaQuery("(min-width: 64rem)");
  const cartSubtotal = usePricedCartSubtotal({ enabled: cartTotalVisible });
  const isCartHydrated = useCartStore((state) => state.isHydrated);
  const wishlistCount = useCartStore((state) => state.wishlist.length);

  // Derived auth state from NextAuth
  const isLoggedIn = status === "authenticated";
  const isLoading = status === "loading";

  // Fetch categories for the category bar — only when the server did not send them (spec 047)
  useEffect(() => {
    if (initialCategories) return;
    async function fetchCategories() {
      try {
        const response = await getCategoryTreeView();

        if (response.success && response.data) {
          setCategories(parentCategories(response.data.categories));
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    }
    fetchCategories();
  }, [initialCategories]);

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && href !== "/";

  return (
    <header className="overflow-visible">
      {/* ── Main Navbar ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm overflow-visible">
        <div className="max-w-300 mx-auto px-3 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo - Desktop only */}
          <Link href="/" className="hidden md:block shrink-0 md:w-34 lg:w-auto">
            <Image
              src="/ibd-logo-main.png"
              alt="Iqbal Book Depot"
              width={165}
              height={43}
              className="object-contain h-auto"
              priority
            />
          </Link>

          {/* Desktop Nav */}
          {/* Tablets are narrow for this row: tighter gaps, and "Home" is left to the logo, so no label wraps */}
          <nav aria-label="Main" className="hidden md:flex items-center gap-3 lg:gap-5 xl:gap-7">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`font-body text-sm py-2 whitespace-nowrap transition-colors duration-200 relative ${
                  link.href === "/" ? "hidden lg:inline " : ""
                }${
                  isNavActive(link.href)
                    ? "text-ibd-navy font-bold"
                    : "text-ibd-dark hover:text-ibd-navy"
                }`}
              >
                {link.label}
                <motion.span
                  layoutId="nav-underline"
                  className="absolute bottom-1 left-0 right-0 h-0.5 bg-ibd-navy rounded-full"
                  initial={false}
                  animate={{ opacity: isNavActive(link.href) ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                />
              </Link>
            ))}

            {/* Orders link - dynamic based on auth status */}
            <Link
              href={isLoggedIn ? "/user/orders" : "/track-order"}
              className={`font-body text-sm py-2 whitespace-nowrap transition-colors duration-200 relative ${
                isNavActive(isLoggedIn ? "/user/orders" : "/track-order")
                  ? "text-ibd-navy font-bold"
                  : "text-ibd-dark hover:text-ibd-navy"
              }`}
            >
              {isLoggedIn ? "My orders" : "Track order"}
              <motion.span
                layoutId="nav-underline-orders"
                className="absolute bottom-1 left-0 right-0 h-0.5 bg-ibd-navy rounded-full"
                initial={false}
                animate={{
                  opacity: isNavActive(isLoggedIn ? "/user/orders" : "/track-order") ? 1 : 0,
                }}
                transition={{ duration: 0.2 }}
              />
            </Link>

            {/* Search: a visible field on wide screens, an icon on tablets. Both open the search dialog. */}
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="hidden xl:flex min-h-11 w-56 items-center gap-2 rounded-full border border-gray-200 bg-ibd-cream px-4 text-left text-sm font-body text-gray-500 transition-colors hover:border-ibd-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy"
            >
              <SearchIcon className="w-4 h-4 shrink-0" />
              Search products…
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className={`${ICON_BTN} xl:hidden text-ibd-dark hover:text-ibd-navy transition-colors duration-200`}
            >
              <SearchIcon className="w-5 h-5" />
            </button>

            {/* Wishlist */}
            <Link
              href="/user/wishlist"
              aria-label={`Wishlist${isCartHydrated && wishlistCount > 0 ? `, ${wishlistCount} saved` : ""}`}
              className={`${ICON_BTN} relative transition-opacity duration-200 hover:opacity-60`}
            >
              <HeartIcon fill={isNavActive("/user/wishlist") ? "#2d3473" : "#1a1a2e"} />
              {isCartHydrated && wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-ibd-navy text-white text-xs font-body font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <Link
              href="/cart"
              aria-label="Shopping Cart"
              className="relative flex min-h-11 min-w-11 items-center justify-center gap-2 transition-opacity duration-200 hover:opacity-60"
            >
              <div className="relative">
                <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
                {isCartHydrated && totalCartItems > 0 && (
                  <span className="absolute -top-1 -right-1 bg-ibd-navy text-white text-xs font-body font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center">
                    {totalCartItems > 99 ? "99+" : totalCartItems}
                  </span>
                )}
              </div>
              {isCartHydrated && cartSubtotal > 0 && (
                <span className="hidden lg:inline font-body text-sm text-ibd-dark font-bold">
                  {formatRs(cartSubtotal)}
                </span>
              )}
            </Link>

            {/* Auth: profile icon when logged in, Login/Signup when logged out */}
            {isLoading ? (
              // Skeleton placeholder while loading NextAuth session to prevent layout shift
              <Skeleton className="h-5 w-16 rounded-full bg-gray-100" />
            ) : isLoggedIn ? (
              <Link
                href="/user"
                aria-label="Profile"
                className={`${ICON_BTN} transition-opacity duration-200 hover:opacity-60`}
              >
                <ProfileIcon fill={isNavActive("/user") ? "#2d3473" : "#1a1a2e"} />
              </Link>
            ) : (
              <Link
                href="/login"
                className="font-body text-xs bg-ibd-navy text-white px-3.5 min-h-11 inline-flex items-center rounded-full hover:bg-ibd-dark transition-colors duration-200 tracking-wide"
              >
                Login/Signup
              </Link>
            )}
          </nav>

          {/* Mobile: hamburger + search + logo + cart */}
          <div className="md:hidden flex items-center justify-between w-full">
            {/* Left: Hamburger + Search */}
            <div className="flex items-center">
              <button
                className={`${ICON_BTN} flex-col gap-1.25 bg-transparent border-none cursor-pointer`}
                onClick={() => setMenuOpen((p) => !p)}
                aria-label="Toggle navigation menu"
                aria-expanded={menuOpen}
              >
                <span
                  className="block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300"
                  style={{ transform: menuOpen ? "rotate(45deg) translate(5px, 5px)" : "none" }}
                />
                <span
                  className="block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300"
                  style={{ opacity: menuOpen ? 0 : 1 }}
                />
                <span
                  className="block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300"
                  style={{ transform: menuOpen ? "rotate(-45deg) translate(5px, -5px)" : "none" }}
                />
              </button>
              <button
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className={`${ICON_BTN} text-ibd-dark hover:text-ibd-navy transition-colors`}
              >
                <SearchIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Center: Logo */}
            <Link href="/" className="absolute left-1/2 transform -translate-x-1/2">
              <Image
                src="/ibd-logo-main.png"
                alt="Iqbal Book Depot"
                width={140}
                height={36}
                className="object-contain h-auto w-27.5 min-[360px]:w-35"
                priority
              />
            </Link>

            {/* Right: Cart with badge */}
            <Link
              href="/cart"
              aria-label="Shopping Cart"
              className={`${ICON_BTN} relative transition-opacity duration-200 hover:opacity-60`}
            >
              <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
              {isCartHydrated && totalCartItems > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-ibd-navy text-white text-[10px] font-body font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center">
                  {totalCartItems > 99 ? "99+" : totalCartItems}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Side Drawer Menu */}
        <AnimatePresence>
          {menuOpen && (
            <MobileMenu
              isOpen={menuOpen}
              onClose={() => setMenuOpen(false)}
              navLinks={navLinks}
              pathname={pathname}
              session={session}
              isLoggedIn={isLoggedIn}
              isLoading={isLoading}
            />
          )}
        </AnimatePresence>
      </div>

      {/* ── Category Bar (left out on checkout / login / register) ── */}
      {!isFocusPage(pathname) && (
        <div className="bg-ibd-navy overflow-visible relative">
          <CategoryBarScroller>
            <Suspense fallback={<div className="h-8" />}>
              <CategoryBar categories={categories} />
            </Suspense>
          </CategoryBarScroller>
        </div>
      )}

      {/* ── Search modal ── */}
      <AnimatePresence>
        {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} categories={categories} />}
      </AnimatePresence>

      <WhatsAppFloat />
    </header>
  );
}

// ── Icons ──────────────────────────────────────────────────────
function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function CartIcon({ fill }: { fill?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke={fill ?? "#1a1a2e"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

function HeartIcon({ fill }: { fill?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke={fill ?? "#1a1a2e"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function ProfileIcon({ fill }: { fill?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke={fill ?? "#1a1a2e"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
