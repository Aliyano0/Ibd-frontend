export interface Product {
  id: number;
  image: string;
  name: string;
  price: string;
  badge?: string;
}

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