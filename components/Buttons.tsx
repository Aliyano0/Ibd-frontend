import type { Product } from "@/types";
import { useCartStore } from "@/store/useCartStore";
import { HeartIcon } from "./SVGs";

export function AddToCartButton({ product, type }: { product: Product, type: "grid" | "list" | "productDetails" | "profileWishlist"
}) {
    const { addItem } = useCartStore();
    const handleAddToCart = () => {
      addItem(product);
      alert(`${product.name} added to cart!`);
    };

    if (type === "profileWishlist") {
      return(
      <button
        onClick={handleAddToCart}
        className="flex-1 bg-ibd-navy text-white font-jaldi font-bold text-xs py-2 rounded-xl hover:bg-ibd-dark transition-colors"
      >
        Add to Cart
      </button>
      )
      } else{
          return (
              <button
                    onClick={handleAddToCart}
                    disabled={!product.inStock}
                    className={type === "list" ? ` font-jaldi font-bold text-sm bg-ibd-navy text-white px-5 py-2 rounded-full hover:bg-ibd-dark transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ` : ` text-xs font-jaldi font-bold bg-ibd-light text-ibd-dark px-3 py-1.5 rounded-full hover:bg-ibd-navy hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ` }
                  >
                    Add to Cart
              </button>
            );
        }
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


export function WishListButton({  product, type }: { product: Product, type: "grid" | "list"| "productDetails" | "profileWishlist" }) {
    const { addToWishlist, removeFromWishlist, wishlist } = useCartStore();
    const handleWishlistToggle = () => {
      if (wishlist.includes(product)) {
        removeFromWishlist(product.id);
      } else {
        addToWishlist(product);
      }
    };

    if (type === "profileWishlist") {
    return (
          <button
                  onClick={handleWishlistToggle}
                  className="w-9 h-9 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-200 transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
    )
  }
    else{
      return (
        <button
        onClick={handleWishlistToggle}
        className={type === "grid" ? "px-4 py-2.5 text-white hover:bg-white/10 transition-colors" : "p-2 rounded-full border border-gray-200 hover:border-ibd-navy hover:text-ibd-navy transition-all"}>
            <HeartIcon className="w-4 h-4" />
        </button>
    )
  }  }