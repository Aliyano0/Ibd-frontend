"use client";
import ProductGridCard from "@/components/ProductGridCard";
import type { Product } from "@/types";
import { motion } from "motion/react";
import {PRODUCTS} from "@/lib/products";


const NEW_ARRIVALS: Product[] = Array.from({ length: 4 }, (_, i) => PRODUCTS[i]);

export default function NewArrivals() {
  return (
    <section className="bg-ibd-cream py-16" id="new-arrivals">
      <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="max-w-300 mx-auto px-6">
        {/* Heading */}
        <div className="text-center mb-10">
          <h2 className="section-title">New Arrivals</h2>
          <div className="title-underline" />
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {NEW_ARRIVALS.map((product, index) => (
            <ProductGridCard key={product.id} product={product} index={index} />
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-10">
          <a href="/products">
          <button className="view-all-btn">View All</button>
          </a>
        </div>
      </motion.div>
    </section>
  );
}