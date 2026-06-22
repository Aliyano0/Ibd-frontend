"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { getCategories } from "@/app/actions/products";
import type { Category } from "@/types/api";

const IMG_CAT = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";

export default function CategorySection() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await getCategories();
        if (response.success && response.data) {
          // Limit to 6 categories for display
          setCategories(response.data.categories.slice(0, 6));
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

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
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-lg overflow-hidden aspect-4/3 bg-gray-200 animate-pulse" />
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.name)}`}
                className="group relative rounded-lg overflow-hidden aspect-4/3 block shadow-[0_4px_16px_rgba(0,0,0,0.14)] transition-all duration-200 hover:scale-[1.03] hover:shadow-[0_10px_32px_rgba(0,0,0,0.2)]"
              >
                <Image
                  src={IMG_CAT}
                  alt={cat.name}
                  fill
                  className="object-cover opacity-[0.82] transition-all duration-300 group-hover:opacity-70 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
                {/* Dark overlay */}
                <div className="absolute inset-0 bg-[rgba(30,30,60,0.54)]" />
                {/* Label */}
                <span className="absolute inset-0 flex items-center justify-center font-jaldi font-bold text-white uppercase text-center tracking-wide px-4 text-shadow-sm">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="font-jaldi text-gray-500">No categories available at the moment.</p>
          </div>
        )}
      </motion.div>
    </section>
  );
}