import type { Product } from "@/types";
import { useCartStore } from "@/store/useCartStore";
import { HeartIcon } from "./SVGs";

export function AddToCartButton({ product, type }: { product: Product, type: "grid" | "list" }) {
    const { addItem } = useCartStore();

    return (
         <button
              onClick={() => { addItem(product); alert(`${product.name} added to cart!`); }}
              disabled={!product.inStock}
              className={type === "list" ? ` font-jaldi font-bold text-sm bg-ibd-navy text-white px-5 py-2 rounded-full hover:bg-ibd-dark transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ` : ` text-xs font-jaldi font-bold bg-ibd-light text-ibd-dark px-3 py-1.5 rounded-full hover:bg-ibd-navy hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ` }
            >
              Add to Cart
            </button>
    );
}

export function QuickAddButton({ product }: { product: Product }) {
    const { addItem } = useCartStore();

    return (
      <button
      onClick={() => { addItem(product); alert(`${product.name} added to cart!`); }}
      disabled={!product.inStock}
      className="flex-1 py-2.5 text-white font-jaldi text-xs tracking-wide border-r border-white/20 hover:bg-white/10 transition-colors">
            Quick Add
      </button>
    )
};


export function WishListButton({ product, type }: { product: Product, type: "grid" | "list" }) {
    return (
        <button
        onClick={() => alert(`Added ${product.name} to wishlist!`)}
        className={type === "grid" ? "px-4 py-2.5 text-white hover:bg-white/10 transition-colors" : "p-2 rounded-full border border-gray-200 hover:border-ibd-navy hover:text-ibd-navy transition-all"}>
            <HeartIcon className="w-4 h-4" />
        </button>
    )
  }  