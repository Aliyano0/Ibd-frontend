"use client";

import { useIsClient } from "@/hooks/useIsClient";
import { useIsNarrowerThan } from "@/hooks/useIsNarrowerThan";
import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/HoverPrefetchLink";
import { categoryPath, hasProducts } from "@/lib/collections";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";

interface CategoryWithChildren {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  _count?: { productCategories?: number };
  children?: CategoryWithChildren[];
}

interface CategoryBarProps {
  categories: CategoryWithChildren[];
}

/** Only what has something to show (spec 065 §4.2): an empty category is a dead end for a shopper */
const offered = (categories: CategoryWithChildren[]): CategoryWithChildren[] =>
  categories
    .filter((category) => category.isActive && hasProducts(category))
    .map((category) => ({ ...category, children: offered(category.children ?? []) }));

export default function CategoryBar({ categories: all }: CategoryBarProps) {
  const categories = offered(all);
  const pathname = usePathname();
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const mounted = useIsClient();
  const buttonRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Mobile bottom sheet state
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [selectedMobileCategory, setSelectedMobileCategory] = useState<CategoryWithChildren | null>(
    null,
  );
  // The bottom sheet replaces the hover menu below this width
  const isMobileView = useIsNarrowerThan(1280);

  const isActive = (category: CategoryWithChildren): boolean =>
    pathname === categoryPath(category) ||
    (category.children ?? []).some((child) => pathname === categoryPath(child));

  const hasChildren = (category: CategoryWithChildren) => {
    return category.children && category.children.length > 0;
  };

  const handleMouseEnter = (cat: CategoryWithChildren) => {
    if (isMobileView) return; // Don't show hover on mobile view

    setHoveredCategory(cat.id);
    const buttonEl = buttonRefs.current[cat.id];
    if (buttonEl) {
      const rect = buttonEl.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom,
        left: rect.left,
      });
    }
  };

  const handleCategoryClick = (e: React.MouseEvent, cat: CategoryWithChildren) => {
    if (isMobileView && hasChildren(cat)) {
      e.preventDefault(); // Prevent navigation
      setSelectedMobileCategory(cat);
      setIsMobileSheetOpen(true);
    }
    // On desktop, let the link navigate normally
  };

  const closeMobileSheet = () => {
    setIsMobileSheetOpen(false);
    setTimeout(() => setSelectedMobileCategory(null), 300); // Clear after animation
  };

  const hoveredCat = categories.find((c) => c.id === hoveredCategory);

  return (
    <>
      {categories.map((cat) => {
        const hasSubs = hasChildren(cat);
        const isHovered = hoveredCategory === cat.id;

        return (
          <div
            key={cat.id}
            ref={(el) => {
              buttonRefs.current[cat.id] = el;
            }}
            className="relative"
            onMouseEnter={() => handleMouseEnter(cat)}
            onMouseLeave={() => !isMobileView && setHoveredCategory(null)}
          >
            <Link
              href={categoryPath(cat)}
              onClick={(e) => handleCategoryClick(e, cat)}
              className={`font-body text-xs whitespace-nowrap transition-colors duration-200 relative py-2 flex items-center gap-1 ${
                isActive(cat) ? "text-white" : "text-white/75 hover:text-white"
              }`}
            >
              {cat.name}
              {hasSubs && (
                <svg
                  className="w-3 h-3 transition-transform duration-200"
                  style={{ transform: isHovered ? "rotate(180deg)" : "rotate(0)" }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              )}
              <motion.span
                layoutId="cat-underline"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-white rounded-full"
                initial={false}
                animate={{ opacity: isActive(cat) ? 1 : 0 }}
                transition={{ duration: 0.2 }}
              />
            </Link>
            {/* The menu below is drawn only when it opens. These are the same links, in the page from the start, so
                search engines can follow them (spec 065 I3). */}
            {hasSubs && (
              <ul hidden>
                {cat.children!.map((child) => (
                  <li key={child.id}>
                    <Link href={categoryPath(child)} prefetch={false}>
                      {child.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      {/* Desktop Hover Dropdown - Portal */}
      {mounted &&
        !isMobileView &&
        hoveredCat &&
        hasChildren(hoveredCat) &&
        typeof window !== "undefined" &&
        createPortal(
          <div
            className="fixed bg-white shadow-xl rounded-lg py-2 min-w-50 z-9999 border border-gray-200"
            style={{
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`,
            }}
            onMouseEnter={() => setHoveredCategory(hoveredCat.id)}
            onMouseLeave={() => setHoveredCategory(null)}
          >
            {hoveredCat
              .children!.filter((c) => c.isActive)
              .map((subcat) => (
                <Link
                  key={subcat.id}
                  href={categoryPath(subcat)}
                  className="block px-4 py-2 font-body text-sm text-ibd-dark hover:bg-gray-50 hover:text-ibd-navy transition-colors"
                >
                  {subcat.name}
                </Link>
              ))}
          </div>,
          document.body,
        )}

      {/* Mobile Bottom Sheet - Portal */}
      {mounted &&
        isMobileView &&
        typeof window !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isMobileSheetOpen && selectedMobileCategory && (
              <>
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 bg-black/50 z-9998"
                  onClick={closeMobileSheet}
                />

                {/* Bottom Sheet */}
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", damping: 30, stiffness: 300 }}
                  className="fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-2xl z-9999 max-h-[70vh] overflow-hidden"
                >
                  {/* Handle */}
                  <div className="flex justify-center py-3 border-b border-gray-200">
                    <div className="w-12 h-1 bg-gray-300 rounded-full" />
                  </div>

                  {/* Header */}
                  <div className="px-4 py-4 border-b border-gray-200 bg-gray-50">
                    <div className="flex items-center justify-between">
                      <h3 className="font-heading text-lg text-ibd-dark">
                        {selectedMobileCategory.name}
                      </h3>
                      <button
                        onClick={closeMobileSheet}
                        className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                        aria-label="Close"
                      >
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                    <p className="font-body text-sm text-gray-500 mt-1">
                      {selectedMobileCategory.children?.filter((c) => c.isActive).length || 0}{" "}
                      subcategories
                    </p>
                  </div>

                  {/* Subcategories List */}
                  <div className="overflow-y-auto max-h-[calc(70vh-120px)]">
                    {selectedMobileCategory.children
                      ?.filter((c) => c.isActive)
                      .map((subcat) => (
                        <Link
                          key={subcat.id}
                          href={categoryPath(subcat)}
                          onClick={closeMobileSheet}
                          className="block px-6 py-4 font-body text-base text-ibd-dark hover:bg-gray-50 active:bg-gray-100 transition-colors border-b border-gray-100 last:border-b-0"
                        >
                          <div className="flex items-center justify-between">
                            <span>{subcat.name}</span>
                            <svg
                              className="w-5 h-5 text-gray-400"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </div>
                        </Link>
                      ))}
                  </div>

                  {/* View All Link */}
                  <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
                    <Link
                      href={categoryPath(selectedMobileCategory)}
                      onClick={closeMobileSheet}
                      className="block text-center font-body font-bold text-ibd-navy hover:text-ibd-dark transition-colors"
                    >
                      View All {selectedMobileCategory.name}
                    </Link>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
