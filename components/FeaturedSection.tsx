import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types";

const IMG_P1 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P2 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P3 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";

const FEATURED_PRODUCTS: Product[] = [
  {  
    id: 1,
    image: IMG_P2, 
    name: "Pencil Set", 
    price: "Rs. 250", 
    badge: "Best Seller",
    priceValue: 250,
    category: "Stationery",
    rating: 4,
    reviewCount: 180,
    inStock: true,
    tags: ["Eco-friendly", "Handmade"],
  },
  {  
    id: 4,
    image: IMG_P1, 
    name: "Pencil Set", 
    price: "Rs. 250", 
    badge: "Best Seller",
    priceValue: 250,
    category: "Stationery",
    rating: 4,
    reviewCount: 180,
    inStock: true,
    tags: ["Eco-friendly", "Handmade"],
  },
  {  
    id: 3,
    image: IMG_P2, 
    name: "Pencil Set", 
    price: "Rs. 250", 
    badge: "Best Seller",
    priceValue: 250,
    category: "Stationery",
    rating: 4,
    reviewCount: 180,
    inStock: true,
    tags: ["Eco-friendly", "Handmade"],
  },
  {  
    id: 2,
    image: IMG_P2, 
    name: "Pencil Set", 
    price: "Rs. 250", 
    badge: "Best Seller",
    priceValue: 250,
    category: "Stationery",
    rating: 4,
    reviewCount: 180,
    inStock: true,
    tags: ["Eco-friendly", "Handmade"],
  },
  
];

export default function FeaturedSection() {
  return (
    <section className="bg-white py-16" id="featured">
      <div className="max-w-300 mx-auto px-6">
        {/* Heading */}
        <div className="text-center mb-10">
          <h2 className="section-title">Featured Products</h2>
          <div className="title-underline" />
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURED_PRODUCTS.map((product) => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-10 ">
          <button className="view-all-btn">View All</button>
        </div>
      </div>
    </section>
  );
}