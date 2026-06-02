"use client";

import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/types";
import { motion } from "motion/react";

const IMG_CAT =
    "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P1 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P2 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P3 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";

const CATEGORIES: Category[] = [
   { id: 1, label: "Pens & Writing Tools", image: IMG_CAT, href: "/products?category=Pens" },
  { id: 2, label: "Journals / Notebooks", image: IMG_P2,  href: "/products?category=Notebooks" },
  { id: 3, label: "Office Supplies",      image: IMG_P1,  href: "/products?category=Office+Supplies" },
  { id: 4, label: "Art & Craft",          image: IMG_P3,  href: "/products?category=Art+%26+Craft" },
  { id: 5, label: "Stationery",           image: IMG_CAT, href: "/products?category=Stationery" },
  { id: 6, label: "Gift Wraps",           image: IMG_P2,  href: "/products?category=Gift+Wraps" },
];

export default function CategorySection() {
  return (
    <section className="bg-white py-16" id="categories">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="max-w-300 mx-auto px-6"
      >
        {/* Heading */}
        <div className="text-center mb-10">
          <h2 className="section-title">Browse by Category</h2>
          <div className="title-underline" />
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href ?? "#"}
              className="group relative rounded-lg overflow-hidden aspect-4/3 block shadow-[0_4px_16px_rgba(0,0,0,0.14)] transition-all duration-200 hover:scale-[1.03] hover:shadow-[0_10px_32px_rgba(0,0,0,0.2)]"
            >
              <Image
                src={cat.image}
                alt={cat.label}
                fill
                className="object-cover opacity-[0.82] transition-all duration-300 group-hover:opacity-70 group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              />
              {/* Dark overlay */}
              <div className="absolute inset-0 bg-[rgba(30,30,60,0.54)]" />
              {/* Label */}
              <span className="absolute inset-0 flex items-center justify-center font-jaldi font-bold text-white uppercase text-center tracking-wide px-4 text-shadow-sm">
                {cat.label}
              </span>
            </Link>
          ))}
        </div>
      </motion.div>
    </section>
  );
}