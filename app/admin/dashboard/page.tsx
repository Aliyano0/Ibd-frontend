"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { getDashboardStats } from "@/app/actions/admin";
import type { DashboardStats } from "@/types/api";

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
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h1 className="font-jacquesShadow text-2xl text-ibd-dark uppercase tracking-wide mb-2">
          Dashboard Overview
        </h1>
        <p className="font-jaldi text-sm text-gray-500">
          Welcome to your admin dashboard. Here's an overview of your store.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`${stat.bg} rounded-xl p-5 border border-gray-100`}
          >
            <p className={`font-jacquesShadow text-3xl ${stat.color} mb-1`}>
              {stat.value}
            </p>
            <p className="font-jaldi text-xs uppercase tracking-widest text-gray-500">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <a href="/admin/products" className="btn-primary text-center">
            Manage Products
          </a>
          <a href="/admin/users" className="btn-primary text-center">
            Manage Users
          </a>
          <a href="/admin/orders" className="btn-primary text-center">
            View Orders
          </a>
          <a href="/admin/products/new" className="font-jaldi font-bold text-sm text-ibd-navy border-2 border-ibd-navy px-5 py-2.5 rounded-xl hover:bg-ibd-navy hover:text-white transition-colors text-center">
            Add New Product
          </a>
        </div>
      </div>
    </div>
  );
}
