import type { Product } from "@/types";

const IMG_P1 = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P2 = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P3 = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_CAT = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";

export const PRODUCTS: Product[] = [
  { id: 1,  image: IMG_P2, name: "Classic Pencil Set",       price: "Rs. 250", priceValue: 250, badge: "Best Seller", category: "Stationery",       rating: 4.8, reviewCount: 124, inStock: true,  tags: ["pencils", "writing"] },
  { id: 2,  image: IMG_P1, name: "Sketch Pens Pack",         price: "Rs. 199", priceValue: 199,                      category: "Pens",              rating: 4.5, reviewCount: 89,  inStock: true,  tags: ["pens", "art"] },
  { id: 3,  image: IMG_P3, name: "Watercolor Set 24pc",      price: "Rs. 850", priceValue: 850, badge: "New",        category: "Art & Craft",       rating: 4.9, reviewCount: 67,  inStock: true,  tags: ["art", "colors"] },
  { id: 4,  image: IMG_CAT,name: "Spiral Notebook A5",       price: "Rs. 320", priceValue: 320,                      category: "Notebooks",         rating: 4.6, reviewCount: 203, inStock: true,  tags: ["notebook", "writing"] },
  { id: 5,  image: IMG_P2, name: "Gel Pen Set — 10pc",       price: "Rs. 180", priceValue: 180, badge: "Sale",       category: "Pens",              rating: 4.3, reviewCount: 156, inStock: true,  tags: ["pens", "gel"] },
  { id: 6,  image: IMG_P1, name: "Handmade Journal",         price: "Rs. 650", priceValue: 650, badge: "New",        category: "Notebooks",         rating: 4.9, reviewCount: 44,  inStock: true,  tags: ["journal", "handmade"] },
  { id: 7,  image: IMG_P3, name: "Colour Pencils 48pc",      price: "Rs. 420", priceValue: 420,                      category: "Art & Craft",       rating: 4.7, reviewCount: 98,  inStock: false, tags: ["pencils", "art"] },
  { id: 8,  image: IMG_CAT,name: "Kraft Envelopes — 50pk",   price: "Rs. 290", priceValue: 290,                      category: "Envelopes",         rating: 4.4, reviewCount: 72,  inStock: true,  tags: ["envelopes", "kraft"] },
  { id: 9,  image: IMG_P2, name: "Premium Fountain Pen",     price: "Rs. 1200",priceValue: 1200,badge: "Premium",    category: "Pens",              rating: 4.8, reviewCount: 33,  inStock: true,  tags: ["pen", "fountain", "premium"] },
  { id: 10, image: IMG_P1, name: "Sticky Notes Set",         price: "Rs. 150", priceValue: 150,                      category: "Stationery",        rating: 4.2, reviewCount: 189, inStock: true,  tags: ["notes", "sticky"] },
  { id: 11, image: IMG_P3, name: "Washi Tape Bundle",        price: "Rs. 380", priceValue: 380, badge: "New",        category: "Art & Craft",       rating: 4.6, reviewCount: 55,  inStock: true,  tags: ["washi", "decorating"] },
  { id: 12, image: IMG_CAT,name: "Manila Envelopes — 25pk",  price: "Rs. 220", priceValue: 220,                      category: "Envelopes",         rating: 4.1, reviewCount: 41,  inStock: true,  tags: ["envelopes", "manila"] },
  { id: 13, image: IMG_P2, name: "Dot Grid Notebook B5",     price: "Rs. 490", priceValue: 490,                      category: "Notebooks",         rating: 4.7, reviewCount: 117, inStock: true,  tags: ["notebook", "dot grid", "bujo"] },
  { id: 14, image: IMG_P1, name: "Stapler + 1000 Staples",   price: "Rs. 340", priceValue: 340,                      category: "Office Supplies",   rating: 4.5, reviewCount: 88,  inStock: true,  tags: ["stapler", "office"] },
  { id: 15, image: IMG_P3, name: "Acrylic Paint Set 12pc",   price: "Rs. 720", priceValue: 720, badge: "New",        category: "Art & Craft",       rating: 4.8, reviewCount: 62,  inStock: false, tags: ["paint", "acrylic"] },
  { id: 16, image: IMG_CAT,name: "Ruler & Geometry Set",     price: "Rs. 210", priceValue: 210,                      category: "Stationery",        rating: 4.3, reviewCount: 134, inStock: true,  tags: ["ruler", "geometry"] },
  { id: 17, image: IMG_P2, name: "Ballpoint Pens — 12pk",    price: "Rs. 160", priceValue: 160, badge: "Best Seller",category: "Pens",              rating: 4.4, reviewCount: 278, inStock: true,  tags: ["pens", "ballpoint"] },
  { id: 18, image: IMG_P1, name: "Cork Pinboard A3",         price: "Rs. 580", priceValue: 580,                      category: "Office Supplies",   rating: 4.6, reviewCount: 49,  inStock: true,  tags: ["pinboard", "cork", "office"] },
  { id: 19, image: IMG_P3, name: "Kraft Gift Wrap Rolls",    price: "Rs. 270", priceValue: 270,                      category: "Gift Wraps",        rating: 4.5, reviewCount: 93,  inStock: true,  tags: ["gift", "wrapping", "kraft"] },
  { id: 20, image: IMG_CAT,name: "Floral Gift Wrap Set",     price: "Rs. 350", priceValue: 350, badge: "New",        category: "Gift Wraps",        rating: 4.7, reviewCount: 61,  inStock: true,  tags: ["gift", "floral"] },
  { id: 21, image: IMG_P2, name: "Calligraphy Pen Set",      price: "Rs. 890", priceValue: 890, badge: "Premium",    category: "Pens",              rating: 4.9, reviewCount: 28,  inStock: true,  tags: ["calligraphy", "pen", "premium"] },
  { id: 22, image: IMG_P1, name: "Leather Journal A5",       price: "Rs. 950", priceValue: 950, badge: "Premium",    category: "Notebooks",         rating: 4.8, reviewCount: 37,  inStock: true,  tags: ["journal", "leather", "premium"] },
  { id: 23, image: IMG_P3, name: "Scissors & Tape Bundle",   price: "Rs. 195", priceValue: 195,                      category: "Office Supplies",   rating: 4.2, reviewCount: 106, inStock: true,  tags: ["scissors", "tape", "office"] },
  { id: 24, image: IMG_CAT,name: "Marker Set — 20 Colors",   price: "Rs. 560", priceValue: 560,                      category: "Art & Craft",       rating: 4.6, reviewCount: 81,  inStock: true,  tags: ["markers", "art"] },
];

export const CATEGORIES = [
  "All",
  "Stationery",
  "Notebooks",
  "Pens",
  "Art & Craft",
  "Envelopes",
  "Gift Wraps",
  "Office Supplies",
];

export const PRICE_MAX = 1200;
export const PRODUCTS_PER_PAGE = 9;