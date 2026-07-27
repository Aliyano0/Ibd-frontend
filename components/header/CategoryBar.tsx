'use client';

import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { Category } from "@/types/api";

interface CategoryBarProps {
  categories: Category[];
}

export default function CategoryBar({ categories }: CategoryBarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeCategory = searchParams.get("category");

  const isActive = (categoryName: string) => {
    return pathname === "/products" && activeCategory === categoryName;
  };

  return (
    <>
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/products?category=${encodeURIComponent(cat.name)}`}
          className={`font-jacques text-xs whitespace-nowrap transition-colors duration-200 relative py-2 ${
            isActive(cat.name) ? "text-white" : "text-white/75 hover:text-white"
          }`}
        >
          {cat.name}
          <motion.span
            layoutId="cat-underline"
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-white rounded-full"
            initial={false}
            animate={{ opacity: isActive(cat.name) ? 1 : 0 }}
            transition={{ duration: 0.2 }}
          />
        </Link>
      ))}
    </>
  );
}
