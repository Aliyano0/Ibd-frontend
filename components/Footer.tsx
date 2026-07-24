"use client";

import React from "react";
import Link from "next/link";
import type { FooterColumn } from "@/types";
import { LocationIcon, MailIcon } from "@/components/SVGs";
import { motion } from "motion/react";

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

const BOTTOM_LINKS = [
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
];

const SOCIAL_LINKS = [
  {
    label: "Facebook",
    hoverColor: "#1877F2",
    link: "#",
    icon: (isHovered: boolean) => (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" stroke={isHovered ? "#1877F2" : "#6B7280"} />
      </svg>
    )
  },
  {
    label: "Instagram",
    hoverColor: "#E1306C",
    link: "#",
    icon: (isHovered: boolean) => (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" stroke={isHovered ? "#E1306C" : "#6B7280"} />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" stroke={isHovered ? "#E1306C" : "#6B7280"} />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" stroke={isHovered ? "#E1306C" : "#6B7280"} />
      </svg>
    )
  },
  {
    label: "WhatsApp",
    hoverColor: "#25D366",
    link: "#",
    icon: (isHovered: boolean) => (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke={isHovered ? "#25D366" : "#6B7280"} />
      </svg>
    )
  },
];

export default function Footer() {
  return (
    <footer className="bg-[#fafafa] border-t border-ibd-border pt-16">
      <div className="max-w-300 mx-auto px-6">
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-[repeat(2,1fr)_1.5fr] gap-8 pb-10">
          {/* Link columns */}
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

          {/* Contact + Social */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{
              duration: 0.5,
              delay: 0.4,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
            className="col-span-1 md:col-span-1"
          >
            <h4 className="font-bold text-base text-ibd-dark mb-4">Contact Us</h4>

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: 0.5 }}
              className="flex items-start gap-2.5 mb-3.5"
            >
              <LocationIcon />
              <div className="text-sm text-gray-500 leading-normal">
                <p className="m-0">Landhi 6, Karachi</p>
                <p className="m-0">Sindh 75160, Pakistan</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: 0.6 }}
              className="flex items-start gap-2.5 mb-3.5"
            >
              <svg className="w-4.5 h-4.5 shrink-0 text-ibd-navy mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <a href="tel:+923332359864" className="text-sm text-gray-500 hover:text-ibd-navy transition-colors">
                +92 333 2359864
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: 0.7 }}
              className="flex items-start gap-2.5 mb-5"
            >
              <MailIcon />
              <a href="mailto:info@iqbalbookdepot.com" className="text-sm text-gray-500 hover:text-ibd-navy transition-colors">
                info@iqbalbookdepot.com
              </a>
            </motion.div>

            <h4 className="font-bold text-base text-ibd-dark mb-3">
              Follow Us
            </h4>
            <div className="flex gap-3 flex-wrap">
              {SOCIAL_LINKS.map(({ label, icon, link, hoverColor }, index) => (
                <SocialIcon
                  key={label}
                  label={label}
                  icon={icon}
                  link={link}
                  hoverColor={hoverColor}
                  index={index}
                />
              ))}
            </div>
          </motion.div>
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
                  className="text-[0.8rem] text-gray-500 hover:text-ibd-navy transition-colors duration-300 relative group inline-block"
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
            className="text-[0.8rem] text-gray-400 m-0"
          >
            © {new Date().getFullYear()} Iqbal Book Depot. All Rights Reserved.
          </motion.p>
        </motion.div>
      </div>
    </footer>
  );
}

function SocialIcon({ label, icon, link, hoverColor, index }: {
  label: string;
  icon: (isHovered: boolean) => JSX.Element;
  link: string;
  hoverColor: string;
  index: number;
}) {
  const [isHovered, setIsHovered] = React.useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{
        duration: 0.3,
        delay: 0.8 + index * 0.1,
        ease: [0.34, 1.56, 0.64, 1]
      }}
    >
      <Link
        href={link}
        aria-label={label}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="block w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm hover:shadow-md transition-all duration-300"
        style={{
          borderColor: isHovered ? hoverColor : undefined,
        }}
      >
        {icon(isHovered)}
      </Link>
    </motion.div>
  );
}
