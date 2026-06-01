"use client";

import { useState } from "react";
import Link from "next/link";
import type { NavLink } from "@/types";

const NAV_LINKS: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Category", href: "/category/all" },
  { label: "About us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const CATEGORY_LINKS: NavLink[] = [
  { label: "Stationery", href: "/category/stationery" },
  { label: "Notebooks", href: "/category/notebooks" },
  { label: "Envelopes", href: "/category/envelopes" },
  { label: "Gift Wraps", href: "/category/gift-wraps" },
  { label: "Office Supplies", href: "/category/office-supplies" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  return (
    <header>
      {/* ── Main Navbar ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-300 mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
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
                className="font-jacques text-sm text-ibd-dark hover:text-ibd-navy transition-colors duration-200"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/cart"
              aria-label="Shopping Cart"
              className="flex items-center p-1 hover:opacity-70 transition-opacity"
            >
              <CartIcon />
            </Link>
          </nav>

          {/* Mobile Hamburger */}
          <button
            className="md:hidden flex flex-col gap-1.25 bg-transparent border-none cursor-pointer p-1"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            <span
              className={`block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300 ${
                menuOpen ? "rotate-45 translate-y-1.75" : ""
              }`}
            />
            <span
              className={`block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300 ${
                menuOpen ? "opacity-0" : ""
              }`}
            />
            <span
              className={`block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300 ${
                menuOpen ? "-rotate-45 -translate-y-1.75" : ""
              }`}
            />
          </button>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-6 py-4 flex flex-col gap-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="font-jacques text-base text-ibd-dark pb-2 border-b border-gray-50 hover:text-ibd-navy transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/cart"
              className="font-jacques text-base text-ibd-dark pb-2 hover:text-ibd-navy transition-colors"
              onClick={() => setMenuOpen(false)}
            >
              Cart
            </Link>
          </div>
        )}
      </div>

      {/* ── Category Bar ── */}
      <div className="bg-ibd-navy">
        <div className="max-w-300 mx-auto px-6 h-9 flex items-center gap-8 overflow-x-auto category-scroll">
          {CATEGORY_LINKS.map((cat) => (
            <Link
              key={cat.label}
              href={cat.href}
              className="font-jacques text-xs text-white whitespace-nowrap hover:opacity-75 transition-opacity"
            >
              {cat.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}

function CartIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#1a1a2e"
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