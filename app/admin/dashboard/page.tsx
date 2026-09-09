"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { getDashboardStats } from "@/app/actions/admin";
import type { DashboardStats } from "@/types/api";

export const dynamic = 'force-dynamic';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await getDashboardStats();
        if (response.success && response.data) {
          setStats(response.data);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="h-8 w-48 bg-gray-100 rounded animate-pulse mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-ibd-cream rounded-xl p-5">
                <div className="h-10 w-16 bg-gray-200 rounded mb-2 animate-pulse" />
                <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
        <p className="font-jaldi text-gray-500">Failed to load dashboard stats</p>
      </div>
    );
  }

  const statCards = [
    { label: "Total Customers", value: stats.customers.total, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "New Customers", value: stats.customers.new, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Total Orders", value: stats.orders.total, color: "text-green-600", bg: "bg-green-50" },
    { label: "Total Revenue", value: `${stats.revenue.currency} ${stats.revenue.total.toLocaleString()}`, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Pending Orders", value: stats.orders.pending, color: "text-orange-600", bg: "bg-orange-50" },
    { label: "Confirmed Orders", value: stats.orders.confirmed, color: "text-indigo-600", bg: "bg-indigo-50" },
    { label: "Delivered Orders", value: stats.orders.delivered, color: "text-teal-600", bg: "bg-teal-50" },
    { label: "Low Stock Products", value: stats.lowStockCount, color: "text-red-600", bg: "bg-red-50" },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <h1 className="font-jacquesShadow text-xl sm:text-2xl text-ibd-dark uppercase tracking-wide mb-1 sm:mb-2">
          Dashboard Overview
        </h1>
        <p className="font-jaldi text-xs sm:text-sm text-gray-500">
          Welcome to your admin dashboard. Here's an overview of your store.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`${stat.bg} rounded-xl p-4 sm:p-5 border border-gray-100`}
          >
            <p className={`font-jacquesShadow text-2xl sm:text-3xl ${stat.color} mb-1`}>
              {stat.value}
            </p>
            <p className="font-jaldi text-xs sm:text-xs uppercase tracking-widest text-gray-500">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <h2 className="font-jaldi font-bold text-xs sm:text-sm uppercase tracking-widest text-ibd-dark mb-3 sm:mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          <a
            href="/admin/products"
            className="flex items-center justify-center gap-2 bg-ibd-navy text-white px-4 sm:px-5 py-3 sm:py-2.5 rounded-xl font-jaldi font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Manage Products
          </a>
          <a
            href="/admin/users"
            className="flex items-center justify-center gap-2 bg-ibd-navy text-white px-4 sm:px-5 py-3 sm:py-2.5 rounded-xl font-jaldi font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            Manage Users
          </a>
          <a
            href="/admin/orders"
            className="flex items-center justify-center gap-2 bg-ibd-navy text-white px-4 sm:px-5 py-3 sm:py-2.5 rounded-xl font-jaldi font-bold text-xs sm:text-sm hover:bg-ibd-dark transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
            View Orders
          </a>
          <a
            href="/admin/products/new"
            className="flex items-center justify-center gap-2 font-jaldi font-bold text-xs sm:text-sm text-ibd-navy border-2 border-ibd-navy px-4 sm:px-5 py-3 sm:py-2.5 rounded-xl hover:bg-ibd-navy hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add New Product
          </a>
        </div>
      </div>
    </div>
  );
}
