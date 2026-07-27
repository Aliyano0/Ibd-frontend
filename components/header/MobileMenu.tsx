'use client';

import { motion } from "motion/react";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";
import type { NavLink } from "@/types";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  navLinks: NavLink[];
  pathname: string;
  session: Session | null;
  isLoggedIn: boolean;
  isLoading: boolean;
}

export default function MobileMenu({
  isOpen,
  onClose,
  navLinks,
  pathname,
  session,
  isLoggedIn,
  isLoading
}: MobileMenuProps) {
  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) && href !== "/";

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        key="drawer-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/50 z-40 md:hidden"
      />

      {/* Drawer */}
      <motion.div
        key="drawer-menu"
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="fixed top-0 left-0 bottom-0 w-[85vw] max-w-[320px] bg-white z-50 md:hidden shadow-2xl flex flex-col"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 h-16 border-b border-gray-100 shrink-0">
          <Link
            href="/"
            className="flex items-center"
            onClick={onClose}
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
            onClick={onClose}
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
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`block font-jacques text-base py-3 px-4 rounded-xl transition-all duration-200 ${
                  isNavActive(link.href)
                    ? "text-ibd-navy font-bold bg-ibd-cream"
                    : "text-ibd-dark hover:text-ibd-navy hover:bg-gray-50"
                }`}
                onClick={onClose}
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
                onClick={onClose}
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
                  onClick={onClose}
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
                    onClose();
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
                  onClick={onClose}
                  className="w-full text-center font-jacques text-sm text-ibd-dark border border-gray-200 py-3 rounded-xl hover:border-ibd-navy hover:text-ibd-navy transition-all"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={onClose}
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
