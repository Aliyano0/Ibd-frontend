"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import type { NavLink } from "@/types";

const NAV_LINKS: NavLink[] = [
  { label: "Home",     href: "/" },
  { label: "Products", href: "/products" },
  { label: "Orders",   href: "/orders" },
  { label: "About us", href: "/about" },
];

export const CATEGORY_LINKS: NavLink[] = [
  { label: "Stationery",      href: "/products?category=Stationery" },
  { label: "Notebooks",       href: "/products?category=Notebooks" },
  { label: "Envelopes",       href: "/products?category=Envelopes" },
  { label: "Gift Wraps",      href: "/products?category=Gift+Wraps" },
  { label: "Office Supplies", href: "/products?category=Office+Supplies" },
  { label: "Art & Crafts",    href: "/products?category=Art+%26+Craft" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && href !== "/";

  return (
    <header>
      {/* ── Main Navbar ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-300 mx-auto px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" className="font-jacquesShadow text-[2rem] text-ibd-dark tracking-wide leading-none">
            IBD
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`font-jacques text-sm transition-colors duration-200 relative ${
                  isNavActive(link.href)
                    ? "text-ibd-navy font-bold"
                    : "text-ibd-dark hover:text-ibd-navy"
                }`}
              >
                {link.label}
                {/* Animated underline indicator */}
                <motion.span
                  layoutId="nav-underline"
                  className="absolute -bottom-px left-0 right-0 h-0.5 bg-ibd-navy rounded-full"
                  initial={false}
                  animate={{ opacity: isNavActive(link.href) ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                />
              </Link>
            ))}

            {/* Cart */}
            <Link
              href="/cart"
              aria-label="Shopping Cart"
              className="flex items-center p-1 transition-opacity duration-200 hover:opacity-60"
            >
              <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
            </Link>

            {/* Profile */}
            <Link
              href="/profile"
              aria-label="Profile"
              className="flex items-center p-1 transition-opacity duration-200 hover:opacity-60"
            >
              <ProfileIcon fill={isNavActive("/profile") ? "#2d3473" : "#1a1a2e"} />
            </Link>
          </nav>

          {/* Mobile right: cart + hamburger */}
          <div className="md:hidden flex items-center gap-3">
            <Link href="/cart" aria-label="Shopping Cart" className="flex items-center p-1 transition-opacity duration-200 hover:opacity-60">
              <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
            </Link>

            <button
              className="flex flex-col gap-1.25 bg-transparent border-none cursor-pointer p-1"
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
          </div>
        </div>

        {/* Mobile Menu — slides open/closed on user tap */}
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.div
              key="mobile-menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.26, ease: "easeInOut" as const }}
              className="md:hidden overflow-hidden bg-white border-t border-gray-100"
            >
              <div className="px-6 py-4 flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className={`block font-jacques text-base py-2.5 border-b border-gray-50 transition-colors duration-150 ${
                      isNavActive(link.href) ? "text-ibd-navy font-bold" : "text-ibd-dark hover:text-ibd-navy"
                    }`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}

                {/* Profile */}
                <Link
                  href="/profile"
                  className={`flex items-center gap-2.5 font-jacques text-base py-2.5 transition-colors duration-150 ${
                    isNavActive("/profile") ? "text-ibd-navy font-bold" : "text-ibd-dark hover:text-ibd-navy"
                  }`}
                  onClick={() => setMenuOpen(false)}
                >
                  <ProfileIcon fill={isNavActive("/profile") ? "#2d3473" : "#1a1a2e"} />
                  Profile
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Category Bar ── */}
      <div className="bg-ibd-navy">
        <div className="max-w-300 mx-auto px-6 h-9 flex items-center gap-8 overflow-x-auto category-scroll">
          <Suspense
            fallback={
              <div className="flex items-center gap-8">
                {CATEGORY_LINKS.map((cat) => (
                  <span key={cat.label} className="font-jacques text-xs text-white/75 whitespace-nowrap">
                    {cat.label}
                  </span>
                ))}
              </div>
            }
          >
            <CategoryBar />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

function CategoryBar() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeCategory = searchParams.get("category");

  const isActive = (href: string) => {
    const url = new URL(href, "http://x");
    return (
      pathname === "/products" &&
      url.searchParams.get("category") === activeCategory
    );
  };

  return (
    <>
      {CATEGORY_LINKS.map((cat) => (
        <Link
          key={cat.label}
          href={cat.href}
          className={`font-jacques text-xs whitespace-nowrap transition-colors duration-200 relative py-2 ${
            isActive(cat.href) ? "text-white" : "text-white/75 hover:text-white"
          }`}
        >
          {cat.label}
          {/* Sliding active indicator */}
          <motion.span
            layoutId="cat-underline"
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-white rounded-full"
            initial={false}
            animate={{ opacity: isActive(cat.href) ? 1 : 0 }}
            transition={{ duration: 0.2 }}
          />
        </Link>
      ))}
    </>
  );
}

function CartIcon({ fill }: { fill?: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={fill ?? "#1a1a2e"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

function ProfileIcon({ fill }: { fill?: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={fill ?? "#1a1a2e"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}