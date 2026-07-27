"use client";

import { useState, Suspense, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useSession, signOut } from "next-auth/react";
import type { NavLink } from "@/types";
import { getProducts, getCategories } from "@/app/actions/products";
import type { Product, Category } from "@/types/api";
import WhatsAppIcon from "@/public/whatsapp-svg/WhatsAppButtonGreenLarge.svg";
import { ImWhatsapp } from "react-icons/im";
import Image from "next/image";
import { useCartStore } from "@/store/useCartStore";

const NAV_LINKS: NavLink[] = [
  { label: "Home",     href: "/" },
  { label: "Products", href: "/products" },
  { label: "About us", href: "/about" },
];

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923332359864"; // Replace with your WhatsApp number

export default function Header() {
  const [menuOpen, setMenuOpen]     = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const cartItems = useCartStore((state) => state.items);
  const totalCartItems = useCartStore((state) => state.totalItems());
  const cartSubtotal = useCartStore((state) => state.subtotal());
  const isCartHydrated = useCartStore((state) => state.isHydrated);

  // Derived auth state from NextAuth
  const isLoggedIn = status === "authenticated";
  const isLoading = status === "loading";

  // Fetch categories for the category bar
  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await getCategories();
        if (response.success && response.data) {
          // Limit to 6 categories for the top bar
          setCategories(response.data.categories.filter(c => c.isActive).slice(0, 6));
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    }
    fetchCategories();
  }, []);

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && href !== "/";

  return (
    <header>
      {/* ── Main Navbar ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-300 mx-auto px-6 h-16 flex items-center justify-between">

          {/* Logo - Desktop only */}
          <Link href="/" className="hidden md:block shrink-0">
            <Image
              src="/ibd-logo-main.png"
              alt="Iqbal Book Depot"
              width={180}
              height={90}
              className="object-contain"
              priority
            />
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

            {/* Orders link - only show for logged-in users */}
            {isLoggedIn && (
              <Link
                href="/user"
                className={`font-jacques text-sm transition-colors duration-200 relative ${
                  isNavActive("/user") ? "text-ibd-navy font-bold" : "text-ibd-dark hover:text-ibd-navy"
                }`}
              >
                Orders
                <motion.span
                  layoutId="nav-underline-orders"
                  className="absolute -bottom-px left-0 right-0 h-0.5 bg-ibd-navy rounded-full"
                  initial={false}
                  animate={{ opacity: isNavActive("/user") ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                />
              </Link>
            )}

            {/* Search trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="flex items-center p-1 text-ibd-dark hover:text-ibd-navy transition-colors duration-200"
            >
              <SearchIcon className="w-5 h-5" />
            </button>

            {/* Cart */}
            <Link href="/cart" aria-label="Shopping Cart" className="relative flex items-center gap-2 p-1 transition-opacity duration-200 hover:opacity-60">
              <div className="relative">
                <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
                {isCartHydrated && totalCartItems > 0 && (
                  <span className="absolute -top-1 -right-1 bg-ibd-navy text-white text-xs font-jaldi font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center">
                    {totalCartItems > 99 ? '99+' : totalCartItems}
                  </span>
                )}
              </div>
              {isCartHydrated && cartSubtotal > 0 && (
                <span className="font-jaldi text-sm text-ibd-dark font-bold">
                  Rs. {cartSubtotal.toFixed(0)}
                </span>
              )}
            </Link>

            {/* Auth: profile icon when logged in, Login + Sign Up when logged out */}
            {isLoading ? (
              // Skeleton placeholder while loading NextAuth session to prevent layout shift
              <div className="w-16 h-5 bg-gray-100 rounded-full animate-pulse" />
            ) : isLoggedIn ? (
              <Link href="/user" aria-label="Profile" className="flex items-center p-1 transition-opacity duration-200 hover:opacity-60">
                <ProfileIcon fill={isNavActive("/user") ? "#2d3473" : "#1a1a2e"} />
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="font-jacques text-sm text-ibd-dark hover:text-ibd-navy transition-colors duration-200"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="font-jacques text-sm bg-ibd-navy text-white px-4 py-1.5 rounded-full hover:bg-ibd-dark transition-colors duration-200"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile: hamburger + search + logo + cart */}
          <div className="md:hidden flex items-center justify-between w-full">
            {/* Left: Hamburger + Search */}
            <div className="flex items-center gap-3">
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
              <button
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className="flex items-center p-1 text-ibd-dark hover:text-ibd-navy transition-colors"
              >
                <SearchIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Center: Logo */}
            <Link href="/" className="absolute left-1/2 transform -translate-x-1/2">
              <Image
                src="/ibd-logo-main.png"
                alt="Iqbal Book Depot"
                width={140}
                height={60}
                className="object-contain"
                priority
              />
            </Link>

            {/* Right: Cart with badge */}
            <Link href="/cart" aria-label="Shopping Cart" className="relative flex items-center p-1 transition-opacity duration-200 hover:opacity-60">
              <CartIcon fill={isNavActive("/cart") ? "#2d3473" : "#1a1a2e"} />
              {isCartHydrated && totalCartItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-ibd-navy text-white text-[10px] font-jaldi font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center">
                  {totalCartItems > 99 ? '99+' : totalCartItems}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Side Drawer Menu */}
        <AnimatePresence>
          {menuOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                key="drawer-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 bg-black/50 z-40 md:hidden"
              />

              {/* Drawer */}
              <motion.div
                key="drawer-menu"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.3, ease: "easeInOut" as const }}
                className="fixed top-0 left-0 bottom-0 w-[85vw] max-w-[320px] bg-white z-50 md:hidden shadow-2xl flex flex-col"
              >
                {/* Drawer Header */}
                <div className="flex items-center justify-between px-6 h-16 border-b border-gray-100 shrink-0">
                  <Link
                    href="/"
                    className="flex items-center"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Image
                      src="/ibd-logo-main.png"
                      alt="Iqbal Book Depot"
                      width={140}
                      height={60}
                      className="object-contain"
                    />
                  </Link>
                  <button
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close menu"
                    className="p-2 text-ibd-dark hover:text-ibd-navy transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Navigation Links - Top Section */}
                <div className="flex-1 overflow-y-auto px-6 py-6">
                  <nav className="flex flex-col gap-1">
                    {NAV_LINKS.map((link) => (
                      <Link
                        key={link.label}
                        href={link.href}
                        className={`block font-jacques text-base py-3 px-4 rounded-xl transition-all duration-200 ${
                          isNavActive(link.href)
                            ? "text-ibd-navy font-bold bg-ibd-cream"
                            : "text-ibd-dark hover:text-ibd-navy hover:bg-gray-50"
                        }`}
                        onClick={() => setMenuOpen(false)}
                      >
                        {link.label}
                      </Link>
                    ))}

                    {/* Orders link - only show for logged-in users */}
                    {isLoggedIn && (
                      <Link
                        href="/user"
                        className={`block font-jacques text-base py-3 px-4 rounded-xl transition-all duration-200 ${
                          isNavActive("/user")
                            ? "text-ibd-navy font-bold bg-ibd-cream"
                            : "text-ibd-dark hover:text-ibd-navy hover:bg-gray-50"
                        }`}
                        onClick={() => setMenuOpen(false)}
                      >
                        Orders
                      </Link>
                    )}
                  </nav>
                </div>

                {/* Account Section - Bottom */}
                <div className="px-6 py-6 border-t border-gray-100 shrink-0">
                  <div className="flex flex-col gap-3">
                    <p className="font-jaldi text-xs text-gray-400 uppercase tracking-widest">My Account</p>

                    {isLoading ? (
                      <div className="w-full h-12 bg-gray-100 rounded-xl animate-pulse" />
                    ) : isLoggedIn ? (
                      <>
                        <Link
                          href="/user"
                          className="flex items-center gap-3 py-3 px-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
                          onClick={() => setMenuOpen(false)}
                        >
                          <ProfileIcon fill="#1a1a2e" />
                          <div className="flex-1 min-w-0">
                            <p className="font-jacques font-bold text-sm text-ibd-dark truncate">
                              {session?.user?.name || session?.user?.email || 'My Profile'}
                            </p>
                            <p className="font-jaldi text-xs text-gray-500">View profile</p>
                          </div>
                        </Link>
                        <button
                          onClick={() => {
                            setMenuOpen(false);
                            signOut({ callbackUrl: '/' });
                          }}
                          className="w-full font-jacques text-sm text-ibd-dark border border-gray-200 py-3 rounded-xl hover:border-ibd-navy hover:text-ibd-navy hover:bg-gray-50 transition-all"
                        >
                          Logout
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <Link
                          href="/login"
                          onClick={() => setMenuOpen(false)}
                          className="w-full text-center font-jacques text-sm text-ibd-dark border border-gray-200 py-3 rounded-xl hover:border-ibd-navy hover:text-ibd-navy transition-all"
                        >
                          Login
                        </Link>
                        <Link
                          href="/register"
                          onClick={() => setMenuOpen(false)}
                          className="w-full text-center font-jacques text-sm bg-ibd-navy text-white py-3 rounded-xl hover:bg-ibd-dark transition-all"
                        >
                          Sign Up
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* ── Category Bar ── */}
      <div className="bg-ibd-navy">
        <div className="max-w-300 mx-auto px-6 h-9 flex items-center gap-8 overflow-x-auto category-scroll">
          <Suspense fallback={
            <div className="flex items-center gap-8">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="h-3 w-20 bg-white/20 rounded animate-pulse"></span>
              ))}
            </div>
          }>
            <CategoryBar categories={categories} />
          </Suspense>
        </div>
      </div>

      {/* ── Search modal ── */}
      <AnimatePresence>
        {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} categories={categories} />}
      </AnimatePresence>


      <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" aria-label="Whatsapp Button">
          <Image src={WhatsAppIcon} alt="Chat on WhatsApp" className="hidden sm:block  fixed sm:w-45 sm:h-12 bottom-4 right-4 z-50"/>
          <ImWhatsapp fill="white" className="block bg-[#25D366] p-2 h-10 w-10 sm:hidden rounded-full fixed bottom-4 right-4 z-50"/>
      </a>
    </header>


  );
}

// ── Search Modal ───────────────────────────────────────────────
function SearchModal({ onClose, categories }: { onClose: () => void; categories: Category[] }) {
  const [query, setQuery]   = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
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

  // Debounced search
  useEffect(() => {
    if (query.trim().length <= 1) {
      setResults([]);
      return;
    }

    setSearching(true);
    const timeoutId = setTimeout(async () => {
      try {
        const response = await getProducts({ search: query.trim(), limit: 6 });
        if (response.success && response.data) {
          setResults(response.data.products);
        }
      } catch (error) {
        console.error('Search failed:', error);
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [query]);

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
            aria-label="Search products"
            className="flex-1 font-jaldi text-base text-ibd-dark placeholder:text-gray-400 bg-transparent border-none outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")}
              aria-label="Clear search"
              className="text-gray-400 hover:text-gray-600 transition-colors shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <button type="button" onClick={onClose}
            aria-label="Close search"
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
                          href={`/product/${product.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-ibd-cream transition-colors group"
                        >
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={product.images?.[0]?.url || '/placeholder-product.jpg'}
                              alt={product.images?.[0]?.altText || product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-jaldi font-bold text-sm text-ibd-dark group-hover:text-ibd-navy transition-colors truncate">
                              {product.name}
                            </p>
                            <p className="font-jaldi text-xs text-gray-400">
                              {typeof product.categories[0].category.name === 'string' ? product.categories[0].category.name : product.categories[0]?.category?.name || 'Uncategorized'}
                            </p>
                          </div>
                          <p className="font-jaldi font-bold text-sm text-ibd-navy shrink-0">Rs. {product.price}</p>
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
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products?category=${encodeURIComponent(cat.name)}`}
                  onClick={handleResultClick}
                  className="font-jaldi font-bold text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full hover:bg-ibd-navy hover:text-white transition-all"
                >
                  {cat.name}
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
function CategoryBar({ categories }: { categories: Category[] }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeCategory = searchParams.get("category");

  const isActive = (categoryName: string) => {
    return pathname === "/products" && activeCategory === categoryName;
  };

  return (
    <>
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/products?category=${encodeURIComponent(cat.name)}`}
          className={`font-jacques text-xs whitespace-nowrap transition-colors duration-200 relative py-2 ${
            isActive(cat.name) ? "text-white" : "text-white/75 hover:text-white"
          }`}
        >
          {cat.name}
          <motion.span
            layoutId="cat-underline"
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-white rounded-full"
            initial={false}
            animate={{ opacity: isActive(cat.name) ? 1 : 0 }}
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