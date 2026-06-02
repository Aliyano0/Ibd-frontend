"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { NavLink } from "@/types";

const NAV_LINKS: NavLink[] = [
  { label: "Home",     href: "/" },
  { label: "Products", href: "/products" },
  { label: "About us", href: "/about" },
  { label: "Contact",  href: "/contact" },
];

export const CATEGORY_LINKS: NavLink[] = [
  { label: "Stationery",      href: "/products?category=Stationery" },
  { label: "Notebooks",       href: "/products?category=Notebooks" },
  { label: "Envelopes",       href: "/products?category=Envelopes" },
  { label: "Gift Wraps",      href: "/products?category=Gift+Wraps" },
  { label: "Office Supplies", href: "/products?category=Office+Supplies" },
  { label: "Art & Crafts", href: "/products?category=Art+%26+Craft" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const pathname = usePathname();

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && href !== "/";

  return (
    <header>
      {/* ── Main Navbar ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-300 mx-auto px-6 h-16 flex items-center justify-between">
          {/* {LOGO} */}
          <Link
            href="/"
            className="font-jacquesShadow text-[2rem] text-ibd-dark tracking-wide leading-none"
          >
            IBD
          </Link>
          
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`font-jacques text-sm transition-colors duration-200 ${
                  isNavActive(link.href)
                    ? "text-ibd-navy font-bold border-b-2 border-ibd-navy pb-0.5"
                    : "text-ibd-dark hover:text-ibd-navy"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link href="/cart" aria-label="Shopping Cart" className="flex items-center p-1 hover:opacity-70 transition-opacity">
              <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
            </Link>
          </nav>

          {/* Hamburger */}
          <button
            className="md:hidden flex flex-col gap-1.25 bg-transparent border-none cursor-pointer p-1"
            onClick={() => setMenuOpen((p) => !p)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            <span className={`block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300 ${menuOpen ? "rotate-45 translate-y-1.75" : ""}`} />
            <span className={`block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300 ${menuOpen ? "opacity-0" : ""}`} />
            <span className={`block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300 ${menuOpen ? "-rotate-45 -translate-y-1.75" : ""}`} />
          </button>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-6 py-4 flex flex-col gap-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`font-jacques text-base pb-2 border-b border-gray-50 transition-colors ${
                  isNavActive(link.href) ? "text-ibd-navy font-bold" : "text-ibd-dark hover:text-ibd-navy"
                }`}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <span className="font-jaldi text-[0.65rem] uppercase tracking-widest text-gray-400 pt-1">
              Categories
            </span>
            {CATEGORY_LINKS.map((cat) => (
              <Link
                key={cat.label}
                href={cat.href}
                className="font-jacques text-sm text-ibd-dark pb-2 border-b border-gray-50 hover:text-ibd-navy transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {cat.label}
              </Link>
            ))}
            <Link href="/cart" className="font-jacques text-base text-ibd-dark pb-2 hover:text-ibd-navy transition-colors" onClick={() => setMenuOpen(false)}>
              Cart
            </Link>
          </div>
        )}
      </div>

      {/* ── Category Bar — wrapped in Suspense because CategoryBar uses useSearchParams ── */}
      <div className="bg-ibd-navy">
        <div className="max-w-300 mx-auto px-6 h-9 flex items-center gap-8 overflow-x-auto category-scroll">
          <Suspense fallback={
            <div className="flex items-center gap-8">
              {CATEGORY_LINKS.map((cat) => (
                <span key={cat.label} className="font-jacques text-xs text-white/75 whitespace-nowrap">
                  {cat.label}
                </span>
              ))}
            </div>
          }>
            <CategoryBar />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

// ── Separate component so useSearchParams is isolated inside Suspense ──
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
          className={`font-jacques text-xs whitespace-nowrap transition-all duration-200 relative py-2 ${
            isActive(cat.href)
              ? "text-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-white after:rounded-full"
              : "text-white/75 hover:text-white"
          }`}
        >
          {cat.label}
        </Link>
      ))}
    </>
  );
}

function CartIcon({fill}: {fill?: string}) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}