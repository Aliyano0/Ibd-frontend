"use client";

import Link from "next/link";
import { motion } from "motion/react";
import dynamic from "next/dynamic";

// Dynamic imports for footer sections
const FooterLinks = dynamic(() => import('./footer/FooterLinks'));
const FooterContact = dynamic(() => import('./footer/FooterContact'));

const BOTTOM_LINKS = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
];

export default function Footer() {
  return (
    <footer className="bg-[#fafafa] border-t border-ibd-border pt-16">
      <div className="max-w-300 mx-auto px-6">
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-[repeat(2,1fr)_1.5fr] gap-8 pb-10">
          {/* Link columns */}
          <FooterLinks />

          {/* Contact + Social */}
          <FooterContact />
        </div>

        {/* Divider */}
        <motion.hr
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="border-none border-t border-ibd-border origin-center"
        />

        {/* Bottom Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.5,
            delay: 0.2,
            ease: [0.25, 0.46, 0.45, 0.94]
          }}
          className="flex flex-col items-center gap-3 py-5"
        >
          <div className="flex gap-6 flex-wrap justify-center">
            {BOTTOM_LINKS.map((link, index) => (
              <motion.div
                key={link.label}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.3,
                  delay: 0.3 + index * 0.05,
                  ease: [0.25, 0.46, 0.45, 0.94]
                }}
              >
                <Link
                  href={link.href}
                  className="text-sm text-gray-500 hover:text-ibd-navy transition-colors duration-300 relative group inline-block"
                >
                  {link.label}
                  <motion.span
                    className="absolute bottom-0 left-0 h-px bg-ibd-navy"
                    initial={{ width: 0 }}
                    whileHover={{ width: "100%" }}
                    transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                  />
                </Link>
              </motion.div>
            ))}
          </div>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="text-sm text-gray-400 m-0"
          >
            © {new Date().getFullYear()} Iqbal Book Depot. All Rights Reserved.
          </motion.p>
        </motion.div>
      </div>
    </footer>
  );
}
