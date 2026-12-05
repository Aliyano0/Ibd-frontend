"use client";

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { thrownFields } from "@/lib/errors";
import { AdminTableSkeleton, AdminCardListSkeleton } from "@/components/ui/skeleton";
import { formatRs } from "@/lib/shipping";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { getProducts } from "@/app/actions/products";
import { getLowStockProducts, deleteProduct } from "@/app/actions/admin";
import type { Product } from "@/types/api";

export const dynamic = "force-dynamic";

export default function AdminProductsPage() {
  // Moderators can look at products and stock; adding, editing and deleting are admin-only (spec 048)
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "low-stock">("all");
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError("");
      try {
        if (filter === "low-stock") {
          const response = await answered(getLowStockProducts(1, 100), LOAD_NO_ANSWER);
          if (response.success && response.data) {
            setProducts(response.data.products);
          } else {
            setError(response.message || "Failed to fetch low stock products");
            setProducts([]);
          }
        } else {
          const response = await answered(
            getProducts({
              limit: 100,
              includeInactive: true, // Admins should see all products including soft-deleted ones
            }),
            LOAD_NO_ANSWER,
          );
          if (response.success && response.data) {
            setProducts(response.data.products);
          } else {
            setError(response.message || "Failed to fetch products");
            setProducts([]);
          }
        }
      } catch (error) {
        console.error("Failed to fetch products:", error);
        setError(thrownFields(error).message || "An error occurred while fetching products");
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, [filter]);

  const handleDelete = async (productId: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    const result = await answered(deleteProduct(productId));
    if (result.success) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } else {
      alert(result.message || "Failed to delete product");
    }
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl text-ibd-dark mb-1 sm:mb-2">
              Product Management
            </h1>
            <p className="font-body text-xs sm:text-sm text-gray-500">
              {isAdmin
                ? "Manage your product catalog, inventory, and pricing"
                : "Products and stock levels (view only)"}
            </p>
          </div>
          {isAdmin && (
            <Link
              href="/admin/products/new"
              className="flex min-h-11 items-center justify-center gap-2 bg-ibd-navy text-white px-4 py-2.5 rounded-xl font-body font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors w-full sm:w-auto shrink-0"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add Product
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <div className="relative flex-1">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl font-body text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter("all")}
              disabled={loading}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                filter === "all"
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              All Products
            </button>
            <button
              onClick={() => setFilter("low-stock")}
              disabled={loading}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                filter === "low-stock"
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Low Stock
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-500 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
            <div>
              <p className="font-body font-bold text-sm text-red-700">Error Loading Products</p>
              <p className="font-body text-xs sm:text-sm text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Products - Desktop Table View */}
      <div className="hidden md:block bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <AdminTableSkeleton label="Loading products" rows={8} columns={6} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {(isAdmin
                      ? ["Product", "SKU", "Price", "Stock", "Status", "Actions"]
                      : ["Product", "SKU", "Price", "Stock", "Status"]
                    ).map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left font-body font-bold text-xs uppercase tracking-widest text-gray-400"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            {product.images && product.images.length > 0 ? (
                              <Image
                                src={product.images[0].url}
                                alt={product.name}
                                fill
                                className="object-cover"
                                sizes="48px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <svg
                                  className="w-6 h-6"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={1.5}
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                                  />
                                </svg>
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-body font-bold text-sm text-ibd-dark leading-tight">
                              {product.name}
                            </p>
                            <p className="font-body text-xs text-gray-500">
                              {product.categories && product.categories.length > 0
                                ? product.categories.map((pc) => pc.category.name).join(", ")
                                : "Uncategorized"}
                            </p>
                            {!(product.images && product.images.length > 0) && (
                              <span className="font-body mt-0.5 inline-block rounded bg-amber-50 px-1.5 text-xs font-semibold text-amber-800">
                                No photo
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-body text-sm text-gray-500">{product.sku}</td>
                      <td className="px-4 py-3 font-body font-bold text-sm text-ibd-navy">
                        {formatRs(product.price)}
                      </td>
                      <td className="px-4 py-3 font-body text-sm text-gray-500">
                        {product.stockQuantity}
                      </td>
                      <td className="px-4 py-3">
                        {!product.isActive ? (
                          <span className="inline-block whitespace-nowrap font-body font-bold text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 border border-gray-300">
                            Deleted
                          </span>
                        ) : (
                          <span
                            className={`inline-block whitespace-nowrap font-body font-bold text-xs px-2.5 py-1 rounded-full ${
                              product.stockQuantity > 0
                                ? "bg-green-50 text-green-700 border border-green-200"
                                : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                          >
                            {product.stockQuantity > 0 ? "In Stock" : "Out of Stock"}
                          </span>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Link
                              href={`/admin/products/${product.id}`}
                              className="inline-flex min-h-8 items-center rounded-lg px-3 font-body text-sm font-semibold text-ibd-navy hover:bg-ibd-cream"
                              aria-label={`Edit ${product.name}`}
                            >
                              Edit
                            </Link>
                            <button
                              onClick={() => handleDelete(product.id)}
                              className="inline-flex min-h-8 items-center rounded-lg px-3 font-body text-sm font-semibold text-red-700 hover:bg-red-50"
                              aria-label={`Delete ${product.name}`}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredProducts.length === 0 && (
                <div className="py-12 text-center">
                  <p className="font-body text-sm text-gray-400">No products found.</p>
                </div>
              )}
            </div>
            <div className="px-4 py-3 border-t border-gray-100">
              <p className="font-body text-xs text-gray-400">
                {filteredProducts.length} of {products.length} products
              </p>
            </div>
          </>
        )}
      </div>

      {/* Products - Mobile Card View */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <AdminCardListSkeleton label="Loading products" rows={4} />
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
            <p className="font-body text-sm text-gray-400">No products found.</p>
          </div>
        ) : (
          <>
            {filteredProducts.map((product) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl border border-gray-100 shadow-sm p-4"
              >
                <div className="flex gap-3 mb-3">
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                    {product.images && product.images.length > 0 ? (
                      <Image
                        src={product.images[0].url}
                        alt={product.name}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg
                          className="w-8 h-8"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.5}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-body font-bold text-sm text-ibd-dark leading-tight mb-1">
                      {product.name}
                    </h2>
                    <p className="font-body text-xs text-gray-500 mb-2">
                      {product.categories && product.categories.length > 0
                        ? product.categories.map((pc) => pc.category.name).join(", ")
                        : "Uncategorized"}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-body font-bold text-sm text-ibd-navy">
                        {formatRs(product.price)}
                      </span>
                      {!product.isActive ? (
                        <span className="inline-block font-body font-bold text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-300">
                          Deleted
                        </span>
                      ) : (
                        <span
                          className={`inline-block font-body font-bold text-xs px-2 py-0.5 rounded-full ${
                            product.stockQuantity > 0
                              ? "bg-green-50 text-green-700 border border-green-200"
                              : "bg-red-50 text-red-700 border border-red-200"
                          }`}
                        >
                          {product.stockQuantity > 0 ? "In Stock" : "Out"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-3 text-xs text-gray-500 font-body">
                    <span>SKU: {product.sku}</span>
                    <span>•</span>
                    <span>Qty: {product.stockQuantity}</span>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="inline-flex min-h-9 items-center rounded-lg px-3 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream"
                        aria-label={`Edit ${product.name}`}
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="inline-flex min-h-9 items-center rounded-lg px-3 font-body text-sm font-bold text-red-700 hover:bg-red-50"
                        aria-label={`Delete ${product.name}`}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="font-body text-xs text-gray-400 text-center">
                {filteredProducts.length} of {products.length} products
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
