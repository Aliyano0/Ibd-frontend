"use client";

import { useState, Suspense, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import type { NavLink } from "@/types";
import { getCategories } from "@/app/actions/products";
import type { Category } from "@/types/api";
import WhatsAppIcon from "@/public/whatsapp-svg/WhatsAppButtonGreenLarge.svg";
import { ImWhatsapp } from "react-icons/im";
import Image from "next/image";
import { useCartStore } from "@/store/useCartStore";

// Dynamic imports for non-critical components
const SearchModal = dynamic(() => import('./header/SearchModal'), { ssr: false });
const MobileMenu = dynamic(() => import('./header/MobileMenu'), { ssr: false });
const CategoryBar = dynamic(() => import('./header/CategoryBar'));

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
            <MobileMenu
              isOpen={menuOpen}
              onClose={() => setMenuOpen(false)}
              navLinks={NAV_LINKS}
              pathname={pathname}
              session={session}
              isLoggedIn={isLoggedIn}
              isLoading={isLoading}
            />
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