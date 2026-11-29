export interface Product {
  id: string; // Changed from number to string (backend uses CUID)
  image: string;
  images: string[];
  name: string;
  price: string;
  priceValue: number;
  originalPrice?: string;
  badge?: string;
  category: string;
  rating: number;
  reviewCount: number;
  stockCount: number | undefined;
  sku: string;
  description: string;
  details: { label: string; value: string }[];
  reviews: Review[] | [];
  inStock: boolean;
  tags: string[];
}

export interface Review {
  id: string; // Changed from number to string for consistency
  author: string;
  avatar: string;
  rating: number;
  date: string;
  title: string;
  body: string;
  verified: boolean;
}

export interface Category {
  id: string; // Changed from number to string
  label: string;
  image: string;
  href?: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface FilterState {
  search: string;
  categories: string[];
  /** Ticked brand and publisher slugs (spec 049) */
  brands: string[];
  priceRange: [number, number];
  sortBy: SortOption;
  inStockOnly: boolean;
  ratings: number[];
}

export type SortOption = "featured" | "price-asc" | "price-desc" | "rating" | "newest";

// ─── Filter Sidebar ───────────────────────────────────────────
export interface FilterSidebarProps {
  filters: FilterState;
  onToggleCategory: (cat: string) => void;
  /** Categories and brands are not here: they live in the address (spec 049 §5) */
  onUpdateFilter: <K extends Exclude<keyof FilterState, "categories" | "brands">>(
    key: K,
    value: FilterState[K],
  ) => void;
  onReset: () => void;
  activeCount: number;
}
