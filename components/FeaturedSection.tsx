"use client";
import { motion } from "motion/react";
import ProductGridCard from "@/components/ProductGridCard";
import type { Product } from "@/types";
import {PRODUCTS} from "@/lib/products";


const FEATURED_PRODUCTS: Product[] = Array.from({ length: 4 }, (_, i) => PRODUCTS[i]);


export default function FeaturedSection() {
  return (
    <section className="bg-white py-16" id="featured">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="max-w-300 mx-auto px-6"
      >
        {/* Heading */}
        <div className="text-center mb-10">
          <h2 className="section-title">Featured Products</h2>
          <div className="title-underline" />
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURED_PRODUCTS.map((product, index) => (
            <ProductGridCard key={product.id} product={product} index={index} />
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-10 ">
          <a href="/products">
          <button className="view-all-btn">View All</button>
          </a>
        </div>
      </motion.div>
    </section>
  );
}