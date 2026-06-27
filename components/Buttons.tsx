import { useState } from "react";
import type { Product } from "@/types/api";
import { useCartStore } from "@/store/useCartStore";
import { HeartIcon } from "./SVGs";
import Toast from "./Toast";
import {motion} from "motion/react";


export function AddToCartButton({ product, type, quantity = 1 }: { product: Product, type: "grid" | "list" | "productDetails" | "profileWishlist", quantity?: number
}) {
    const { addItem } = useCartStore();
    const [showToast, setShowToast] = useState(false);
    const [toastMsg, setToastMsg] = useState("");

    const triggerToast = (msg: string) => {
      setToastMsg(msg);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2800);
    };

    const handleAddToCart = () => {
      // Transform Product to CartItem format
      const cartItem = {
        id: product.id,
        name: product.name,
        price: `Rs. ${product.price}`,
        priceValue: typeof product.price === 'number' ? product.price : parseFloat(String(product.price)),
        image: product.images?.[0]?.url || '/placeholder-product.jpg',
        category: product.category.name,
      };
      addItem(cartItem, quantity);
      triggerToast(`${quantity > 1 ? `${quantity}x ` : ''}${product.name} added to cart`);
    };
    if(type === "productDetails"){
      return(
        <>
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={!product.inStock}
                onClick={handleAddToCart}
                className="flex-1 bg-ibd-navy text-white font-jaldi font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                  <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
                </svg>
                {product.inStock ? "Add to Cart" : "Out of Stock"}
              </motion.button>
              <Toast message={toastMsg} show={showToast} />
    </>
    )}
    else if (type === "profileWishlist") {
      return(
        <>
        <motion.button
          whileTap={{ scale: 0.97 }}
          disabled={!product.inStock}
          onClick={handleAddToCart}
          className="flex-1 bg-ibd-navy text-white font-jaldi font-bold text-xs py-2 rounded-xl hover:bg-ibd-dark transition-colors"
        >
          Add to Cart
        </motion.button>
        <Toast message={toastMsg} show={showToast} />
      </>
      )
      } else{
          return (
              <>
                <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleAddToCart}
                      disabled={!product.inStock}
                      className={type === "list" ? ` font-jaldi font-bold text-sm bg-ibd-navy text-white px-5 py-2 rounded-full hover:bg-ibd-dark transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ` : ` text-xs font-jaldi font-bold bg-ibd-light text-ibd-dark px-3 py-1.5 rounded-full hover:bg-ibd-navy hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ` }
                    >
                      Add to Cart
                </motion.button>
                <Toast message={toastMsg} show={showToast} />
              </>
            );
        }
}

export function QuickAddButton({ product }: { product: Product }) {
    const { addItem } = useCartStore();
    const [showToast, setShowToast] = useState(false);
    const [toastMsg, setToastMsg] = useState("");

    const triggerToast = (msg: string) => {
      setToastMsg(msg);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2800);
    };

    const handleQuickAdd = () => {
      // Transform Product to CartItem format
      const cartItem = {
        id: product.id,
        name: product.name,
        price: `Rs. ${product.price}`,
        priceValue: typeof product.price === 'number' ? product.price : parseFloat(String(product.price)),
        image: product.images?.[0]?.url || '/placeholder-product.jpg',
        category: product.category.name,
      };
      addItem(cartItem);
      triggerToast(`${product.name} added to cart`);
    };

    return (
      <>
        <button
        onClick={handleQuickAdd}
        disabled={!product.inStock}
        className="flex-1 py-2.5 text-white font-jaldi text-xs tracking-wide border-r border-white/20 hover:bg-white/10 transition-colors">
              Quick Add
        </button>
        <Toast message={toastMsg} show={showToast} />
      </>
    )
};


export function WishListButton({  product, type }: { product: Product, type: "grid" | "list"| "productDetails" | "profileWishlist" }) {
    const { addToWishlist, removeFromWishlist, wishlist } = useCartStore();
    const [showToast, setShowToast] = useState(false);
    const [toastMsg, setToastMsg] = useState("");
    const [wishlisted, setWishlisted]     = useState(false);


    const triggerToast = (msg: string) => {
      setToastMsg(msg);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2800);
    };

    const handleWishlistToggle = () => {
      const isInWishlist = wishlist.some((item) => item.id === product.id);
      if (isInWishlist) {
        removeFromWishlist(product.id);
        setWishlisted(false)
        triggerToast("Removed from wishlist");
      } else {
        setWishlisted(true);
        addToWishlist(product);
        triggerToast("Added to wishlist");
      }
    };


    if (type === "productDetails"){
      return(
        <>
          <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={handleWishlistToggle}
                className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center transition-all duration-200 ${
                  wishlisted ? "border-red-400 bg-red-50 text-red-500" : "border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-400"
                  }`}
                  >
                <svg className="w-5 h-5" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
                </svg>
          </motion.button>
              {/* ── Toast ── */}
              <Toast message={toastMsg} show={showToast} />
        </>
   )}
    else if (type === "profileWishlist") {
      return (
        <>
            <motion.button
                whileTap={{ scale: 0.93 }}
                    onClick={handleWishlistToggle}
                    className="w-9 h-9 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-200 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </motion.button>
            <Toast message={toastMsg} show={showToast} />
          </>
    )
  }
    else{
      return (
        <>
          <motion.button
                whileTap={{ scale: 0.93 }}
          onClick={handleWishlistToggle}
          className={type === "grid" ? "px-4 py-2.5 text-white hover:bg-white/10 transition-colors" : "p-2 rounded-full border border-gray-200 hover:border-ibd-navy hover:text-ibd-navy transition-all"}>
              <HeartIcon className="w-4 h-4" />
          </motion.button>
          <Toast message={toastMsg} show={showToast} />
        </>
    )
  }  }