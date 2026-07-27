"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { getCategories } from "@/app/actions/products";
import type { Category } from "@/types/api";

const IMG_CAT = "https://res.cloudinary.com/dcfbribvg/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/category-section-optimized.jpg";

export default function CategorySection() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await getCategories();
        if (response.success && response.data) {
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
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{
          duration: 0.8,
          delay: 0.2,
          ease: [0.25, 0.46, 0.45, 0.94]
        }}
        className="max-w-300 mx-auto px-6"
      >
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.6,
            ease: [0.25, 0.46, 0.45, 0.94]
          }}
          className="text-center mb-10"
        >
          <h2 className="section-title">Browse by Category</h2>
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.8,
              delay: 0.3,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
            className="title-underline"
          />
        </motion.div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: i * 0.1,
                  ease: [0.25, 0.46, 0.45, 0.94]
                }}
                className="rounded-lg overflow-hidden aspect-4/3 bg-gray-200"
              >
                <div className="w-full h-full animate-pulse" />
              </motion.div>
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat, index) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.1,
                  ease: [0.25, 0.46, 0.45, 0.94]
                }}
              >
                <Link
                  href={`/products?category=${encodeURIComponent(cat.name)}`}
                  className="group relative rounded-lg overflow-hidden aspect-4/3 block shadow-[0_4px_16px_rgba(0,0,0,0.14)] will-change-transform"
                >
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{
                      duration: 0.4,
                      ease: [0.34, 1.56, 0.64, 1]
                    }}
                    className="w-full h-full relative"
                  >
                    <div className="absolute inset-0 overflow-hidden">
                      <motion.div
                        whileHover={{ scale: 1.1 }}
                        transition={{
                          duration: 0.7,
                          ease: [0.25, 0.46, 0.45, 0.94]
                        }}
                        className="w-full h-full"
                      >
                        <Image
                          src={IMG_CAT}
                          alt={cat.name}
                          fill
                          className="object-cover opacity-[0.82]"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                      </motion.div>
                    </div>

                    {/* Dark overlay */}
                    <motion.div
                      initial={{ opacity: 0.54 }}
                      whileHover={{ opacity: 0.4 }}
                      transition={{ duration: 0.3 }}
                      className="absolute inset-0 bg-[rgba(30,30,60,0.54)]"
                    />

                    {/* Label */}
                    <motion.span
                      initial={{ y: 0 }}
                      whileHover={{ y: -4 }}
                      transition={{
                        duration: 0.3,
                        ease: [0.34, 1.56, 0.64, 1]
                      }}
                      className="absolute inset-0 flex items-center justify-center font-jaldi font-bold text-white uppercase text-center tracking-wide px-4 text-shadow-sm will-change-transform"
                    >
                      {cat.name}
                    </motion.span>

                    {/* Shine effect on hover */}
                    <motion.div
                      initial={{ x: '-100%', opacity: 0 }}
                      whileHover={{ x: '100%', opacity: 0.3 }}
                      transition={{
                        duration: 0.6,
                        ease: "easeInOut"
                      }}
                      className="absolute inset-0 bg-linear-to-r from-transparent via-white to-transparent pointer-events-none"
                      style={{ transform: 'skewX(-20deg)' }}
                    />
                  </motion.div>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="text-center py-12"
          >
            <p className="font-jaldi text-gray-500">No categories available at the moment.</p>
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}
