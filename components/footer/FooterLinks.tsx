'use client';

import Link from "next/link";
import { motion } from "motion/react";
import type { FooterColumn } from "@/types";

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Shop",
    links: [
      { label: "All Products", href: "/products" },
      { label: "Notebooks & Registers", href: "/products?category=Notebooks" },
      { label: "Writing Instruments", href: "/products?category=Writing" },
      { label: "Office Supplies", href: "/products?category=Office" },
      { label: "Art Supplies", href: "/products?category=Art" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Terms & Conditions", href: "/terms-and-conditions" },
      { label: "Contact Us", href: "/about#contact" },
    ],
  },
];

export default function FooterLinks() {
  return (
    <>
      {FOOTER_COLUMNS.map((col, colIndex) => (
        <motion.div
          key={col.title}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{
            duration: 0.5,
            delay: colIndex * 0.1,
            ease: [0.25, 0.46, 0.45, 0.94]
          }}
        >
          <h4 className="font-bold text-base text-ibd-dark mb-4">
            {col.title}
          </h4>
          <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
            {col.links.map((link, linkIndex) => (
              <motion.li
                key={link.label}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.3,
                  delay: colIndex * 0.1 + linkIndex * 0.05,
                  ease: [0.25, 0.46, 0.45, 0.94]
                }}
              >
                <Link
                  href={link.href}
                  className="text-sm text-gray-500 hover:text-ibd-navy transition-colors duration-300 inline-block relative group"
                >
                  {link.label}
                  <motion.span
                    className="absolute bottom-0 left-0 h-px bg-ibd-navy"
                    initial={{ width: 0 }}
                    whileHover={{ width: "100%" }}
                    transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                  />
                </Link>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      ))}
    </>
  );
}
