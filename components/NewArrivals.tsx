"use client";
import ProductGridCard from "@/components/ProductGridCard";
import { motion } from "motion/react";
import { getNewArrivals } from "@/app/actions/products";
import { useEffect, useState } from "react";
import type { Product } from "@/types/api";

export default function NewArrivals() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await getNewArrivals(8);
        if (response.success && response.data) {
          setProducts(response.data);
        }
      } catch (error) {
        console.error('Failed to fetch new arrivals:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, []);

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
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-4/3 bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-3 w-16 bg-gray-200 rounded" />
                  <div className="h-4 w-3/4 bg-gray-200 rounded" />
                  <div className="h-3 w-24 bg-gray-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 4).map((product, index) => (
              <ProductGridCard key={product.id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="font-jaldi text-gray-500">No new arrivals available at the moment.</p>
          </div>
        )}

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