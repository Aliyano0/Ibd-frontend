"use client";

import { motion } from "motion/react";
import dynamic from "next/dynamic";
import type { Product } from "@/types/api";

// Dynamic import for carousel functionality
const ProductCarousel = dynamic(() => import('./product-section/ProductCarousel'));

interface ProductSectionProps {
  title: string;
  sectionId: string;
  fetchProducts: (limit: number) => Promise<{ success: boolean; data?: Product[] }>;
  backgroundColor?: "white" | "cream";
  emptyMessage?: string;
  limit?: number;
}

export default function ProductSection({
  title,
  sectionId,
  fetchProducts,
  backgroundColor = "white",
  emptyMessage = "No products available at the moment.",
  limit = 12,
}: ProductSectionProps) {
  const bgClass = backgroundColor === "white" ? "bg-white" : "bg-ibd-cream";

  return (
    <section className={`${bgClass} py-16 overflow-hidden`} id={sectionId}>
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
          <h2 className="section-title">{title}</h2>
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

        {/* Carousel - dynamically loaded */}
        <ProductCarousel
          fetchProducts={fetchProducts}
          limit={limit}
          backgroundColor={backgroundColor}
          emptyMessage={emptyMessage}
          title={title}
        />
      </motion.div>
    </section>
  );
}
