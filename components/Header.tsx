"use client";

import { useState, Suspense, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import type { NavLink } from "@/types";
import { PRODUCTS } from "@/lib/products";

const NAV_LINKS: NavLink[] = [
  { label: "Home",     href: "/" },
  { label: "Products", href: "/products" },
  { label: "Orders",   href: "/user" },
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
  const [menuOpen, setMenuOpen]     = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && href !== "/";

  return (
    <header>
      {/* ── Main Navbar ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-300 mx-auto px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" className="font-jacquesShadow text-[2rem] text-ibd-dark tracking-wide leading-none shrink-0">
            IBD
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`font-jacques text-sm transition-colors duration-200 relative ${
                  isNavActive(link.href) ? "text-ibd-navy font-bold" : "text-ibd-dark hover:text-ibd-navy"
                }`}
              >
                {link.label}
                <motion.span
                  layoutId="nav-underline"
                  className="absolute -bottom-px left-0 right-0 h-0.5 bg-ibd-navy rounded-full"
                  initial={false}
                  animate={{ opacity: isNavActive(link.href) ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                />
              </Link>
            ))}

            {/* Search trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="flex items-center p-1 text-ibd-dark hover:text-ibd-navy transition-colors duration-200"
            >
              <SearchIcon className="w-5 h-5" />
            </button>

            {/* Cart */}
            <Link href="/cart" aria-label="Shopping Cart" className="flex items-center p-1 transition-opacity duration-200 hover:opacity-60">
              <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
            </Link>

            {/* Profile */}
            <Link href="/user" aria-label="Profile" className="flex items-center p-1 transition-opacity duration-200 hover:opacity-60">
              <ProfileIcon fill={isNavActive("/user") ? "#2d3473" : "#1a1a2e"} />
            </Link>
          </nav>

          {/* Mobile right: search + cart + hamburger */}
          <div className="md:hidden flex items-center gap-3">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="flex items-center p-1 text-ibd-dark hover:text-ibd-navy transition-colors"
            >
              <SearchIcon className="w-5 h-5" />
            </button>
            <Link href="/cart" aria-label="Shopping Cart" className="flex items-center p-1 transition-opacity duration-200 hover:opacity-60">
              <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
            </Link>
            <button
              className="flex flex-col gap-1.25 bg-transparent border-none cursor-pointer p-1"
              onClick={() => setMenuOpen((p) => !p)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              <span className="block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300"
                style={{ transform: menuOpen ? "rotate(45deg) translate(5px, 5px)" : "none" }} />
              <span className="block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300"
                style={{ opacity: menuOpen ? 0 : 1 }} />
              <span className="block w-6 h-0.5 bg-ibd-dark rounded-sm transition-all duration-300"
                style={{ transform: menuOpen ? "rotate(-45deg) translate(5px, -5px)" : "none" }} />
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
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
                <Link
                  href="/user"
                  className={`flex items-center gap-2.5 font-jacques text-base py-2.5 transition-colors duration-150 ${
                    isNavActive("/user") ? "text-ibd-navy font-bold" : "text-ibd-dark hover:text-ibd-navy"
                  }`}
                  onClick={() => setMenuOpen(false)}
                >
                  <ProfileIcon fill={isNavActive("/user") ? "#2d3473" : "#1a1a2e"} />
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
          <Suspense fallback={
            <div className="flex items-center gap-8">
              {CATEGORY_LINKS.map((cat) => (
                <span key={cat.label} className="font-jacques text-xs text-white/75 whitespace-nowrap">{cat.label}</span>
              ))}
            </div>
          }>
            <CategoryBar />
          </Suspense>
        </div>
      </div>

      {/* ── Search modal ── */}
      <AnimatePresence>
        {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
      </AnimatePresence>
    </header>
  );
}

// ── Search Modal ───────────────────────────────────────────────
function SearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery]   = useState("");
  const inputRef            = useRef<HTMLInputElement>(null);
  const router              = useRouter();

  // Autofocus on open
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const results = query.trim().length > 1
    ? PRODUCTS.filter((p) =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.category.toLowerCase().includes(query.toLowerCase()) ||
        p.tags.some((t) => t.toLowerCase().includes(query.toLowerCase()))
      ).slice(0, 6)
    : [];

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/products?search=${encodeURIComponent(query.trim())}`);
    onClose();
  };

  const handleResultClick = () => onClose();

  return (
    <>
      {/* Backdrop */}
      <motion.div
        key="search-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 z-50"
      />

      {/* Panel */}
      <motion.div
        key="search-panel"
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.22, ease: "easeOut" as const }}
        className="fixed top-0 left-0 right-0 z-50 bg-white shadow-2xl"
      >
        {/* Search input row */}
        <form onSubmit={handleSubmit} className="max-w-300 mx-auto px-6 h-16 flex items-center gap-4">
          <SearchIcon className="w-5 h-5 text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, categories, tags…"
            className="flex-1 font-jaldi text-base text-ibd-dark placeholder:text-gray-400 bg-transparent border-none outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")}
              className="text-gray-400 hover:text-gray-600 transition-colors shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <button type="button" onClick={onClose}
            className="font-jaldi text-sm text-gray-500 hover:text-ibd-dark transition-colors shrink-0">
            Cancel
          </button>
        </form>

        {/* Results dropdown */}
        <AnimatePresence>
          {(results.length > 0 || query.trim().length > 1) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="border-t border-gray-100 overflow-hidden max-h-105 overflow-y-auto"
            >
              <div className="max-w-300 mx-auto px-6 py-3">
                {results.length > 0 ? (
                  <>
                    <p className="font-jaldi text-xs text-gray-400 uppercase tracking-widest mb-3">
                      {results.length} result{results.length !== 1 ? "s" : ""} for &ldquo;{query}&rdquo;
                    </p>
                    <div className="space-y-1">
                      {results.map((product) => (
                        <Link
                          key={product.id}
                          href={`/product/${product.id}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-ibd-cream transition-colors group"
                        >
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-jaldi font-bold text-sm text-ibd-dark group-hover:text-ibd-navy transition-colors truncate">
                              {product.name}
                            </p>
                            <p className="font-jaldi text-xs text-gray-400">{product.category}</p>
                          </div>
                          <p className="font-jaldi font-bold text-sm text-ibd-navy shrink-0">{product.price}</p>
                        </Link>
                      ))}
                    </div>
                    {/* View all results link */}
                    <Link
                      href={`/products?search=${encodeURIComponent(query.trim())}`}
                      onClick={handleResultClick}
                      className="flex items-center justify-center gap-2 mt-3 py-2.5 font-jaldi font-bold text-sm text-ibd-navy border border-ibd-navy/20 rounded-xl hover:bg-ibd-navy hover:text-white transition-all"
                    >
                      View all results for &ldquo;{query}&rdquo;
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                      </svg>
                    </Link>
                  </>
                ) : (
                  <div className="py-8 text-center">
                    <p className="font-jaldi text-sm text-gray-400">
                      No results found for &ldquo;{query}&rdquo;
                    </p>
                    <p className="font-jaldi text-xs text-gray-300 mt-1">Try a different keyword or browse by category.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state — quick links */}
        {query.trim().length <= 1 && (
          <div className="border-t border-gray-100 max-w-300 mx-auto px-6 py-4">
            <p className="font-jaldi text-xs text-gray-400 uppercase tracking-widest mb-3">Browse Categories</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_LINKS.map((cat) => (
                <Link
                  key={cat.label}
                  href={cat.href}
                  onClick={handleResultClick}
                  className="font-jaldi font-bold text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full hover:bg-ibd-navy hover:text-white transition-all"
                >
                  {cat.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}

// ── Category Bar ───────────────────────────────────────────────
function CategoryBar() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeCategory = searchParams.get("category");

  const isActive = (href: string) => {
    const url = new URL(href, "http://x");
    return pathname === "/products" && url.searchParams.get("category") === activeCategory;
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

// ── Icons ──────────────────────────────────────────────────────
function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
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