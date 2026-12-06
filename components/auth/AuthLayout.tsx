"use client";

import Link from "next/link";
import { motion } from "motion/react";

/**
 * The frame of every auth page (spec 058 F2): the IBD mark, the heading, an optional line under it, and the white
 * card that holds the form. An empty `subtitle` leaves the line out.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link
            href="/"
            className="font-heading text-ibd-dark text-4xl tracking-widest inline-block"
          >
            IBD
          </Link>
          <h1 className="font-body font-bold text-xl text-ibd-dark mt-2">{title}</h1>
          {subtitle && <p className="font-body text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">{children}</div>
      </motion.div>
    </div>
  );
}
