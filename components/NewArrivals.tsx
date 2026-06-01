import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types";

const IMG_P1 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P2 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P3 =
  "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";

const NEW_ARRIVALS: Product[] = [
  { id: 1, image: IMG_P3, name: "Watercolor Set", price: "Rs. 350", badge: "New" },
  { id: 2, image: IMG_P1, name: "Sketch Pens Pack", price: "Rs. 199" },
  { id: 3, image: IMG_P2, name: "Art Pencils Set", price: "Rs. 280", badge: "New" },
  { id: 4, image: IMG_P3, name: "Colour Pencils", price: "Rs. 320" },
];

export default function NewArrivals() {
  return (
    <section className="bg-ibd-cream py-16" id="new-arrivals">
      <div className="max-w-300 mx-auto px-6">
        {/* Heading */}
        <div className="text-center mb-10">
          <h2 className="section-title">New Arrivals</h2>
          <div className="title-underline" />
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {NEW_ARRIVALS.map((product) => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-10">
          <button className="view-all-btn">View All</button>
        </div>
      </div>
    </section>
  );
}