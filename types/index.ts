// export interface Product {
//   id: number;
//   image: string;
//   name: string;
//   price: string;
//   priceValue: number;
//   badge?: string;
// }

export interface Category {
  id: number;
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


export interface Product {
  id: number;
  image: string;
  name: string;
  price: string;
  priceValue: number;
  badge?: string;
  category: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  tags: string[];
}


export interface FilterState {
  search: string;
  categories: string[];
  priceRange: [number, number];
  sortBy: SortOption;
  inStockOnly: boolean;
  ratings: number[];
}

export type SortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "rating"
  | "newest";