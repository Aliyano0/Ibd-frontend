"use client";

import Link from "next/link";
import type { FooterColumn } from "@/types";
import { LocationIcon, MailIcon, FacebookIcon, TwitterIcon, InstagramIcon } from "@/components/SVGs";
import { motion } from "motion/react";

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Home", href: "#" },
      { label: "A4 Papers", href: "#" },
      { label: "Web-design", href: "#" },
      { label: "Content", href: "#" },
      { label: "Integrations", href: "#" },
    ],
  },
  {
    title: "Use Cases",
    links: [
      { label: "Web-designers", href: "#" },
      { label: "Marketers", href: "#" },
      { label: "Small Business", href: "#" },
      { label: "Website Builder", href: "#" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Academy", href: "#" },
      { label: "Blog", href: "#" },
      { label: "Themes", href: "#" },
      { label: "Hosting", href: "#" },
      { label: "Developers", href: "#" },
      { label: "Support", href: "#" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "#" },
      { label: "FAQs", href: "#" },
      { label: "Teams", href: "#" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
];

const BOTTOM_LINKS = [
  { label: "Privacy Policy", href: "#" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
  { label: "Sales and Refunds", href: "#" },
  { label: "Legal", href: "#" },
  { label: "Site Map", href: "#" },
];

const SOCIAL_LINKS = [
  { label: "Facebook", Icon: FacebookIcon, hexColor: "#1877F2", link: "#" },
  { label: "Twitter", Icon: TwitterIcon, hexColor: "#1DA1F2", link: "#" },
  { label: "Instagram", Icon: InstagramIcon, hexColor: "#E1306C", link: "#" },
];

export default function Footer() {
  return (
    <footer className="bg-[#fafafa] border-t border-ibd-border pt-16">
      <div className="max-w-300 mx-auto px-6">
        {/* Top Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-[repeat(4,1fr)_1.5fr] gap-8 pb-10">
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
            className="col-span-2 lg:col-span-1"
          >
            <h4 className="font-bold text-base text-ibd-dark mb-4">Contact</h4>

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: 0.5 }}
              className="flex items-start gap-2.5 mb-3.5"
            >
              <LocationIcon />
              <p className="text-sm text-gray-500 leading-normal m-0">
                Landhi No.6, AlamghirMarket, Karachi.
                <br />
                Landhi Rd, Sector 36 C Landhi Town, Karachi, Pakistan.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: 0.6 }}
              className="flex items-start gap-2.5 mb-5"
            >
              <MailIcon />
              <p className="text-sm text-gray-500 m-0">info@iqbalbookdepot.com</p>
            </motion.div>

            <h4 className="font-bold text-base text-ibd-dark mb-3">
              Follow Us
            </h4>
            <div className="flex gap-2.5 flex-wrap">
              {SOCIAL_LINKS.map(({ label, Icon, link, hexColor }, index) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.3,
                    delay: 0.7 + index * 0.1,
                    ease: [0.34, 1.56, 0.64, 1]
                  }}
                >
                  <Link
                    href={link}
                    aria-label={label}
                    className="block w-8.5 h-8.5 rounded-full bg-white border border-ibd-border flex items-center justify-center shadow-[0_2px_6px_rgba(24,39,75,0.08)] group relative overflow-hidden will-change-transform"
                  >
                    <motion.div
                      className="absolute inset-0 rounded-full"
                      initial={{ scale: 0, opacity: 0 }}
                      whileHover={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                      style={{ backgroundColor: hexColor }}
                    />
                    <motion.div
                      className="relative z-10"
                      whileHover={{ scale: 1.1 }}
                      transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
                    >
                      <Icon />
                    </motion.div>
                  </Link>
                </motion.div>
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
            © {new Date().getFullYear()} IBD. All Rights Reserved.
          </motion.p>
        </motion.div>
      </div>
    </footer>
  );
}
