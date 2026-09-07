import { useState, memo, useEffect } from "react";
import { useSession } from "next-auth/react";
import type { Product } from "@/types/api";
import { useCartStore } from "@/store/useCartStore";
import { addToCart } from "@/app/actions/cart";
import { checkStock } from "@/app/actions/products";
import { withCartRetry } from "@/lib/retry";
import { HeartIcon } from "./SVGs";
import Toast from "./Toast";
import { motion } from "motion/react";

export const AddToCartButton = memo(function AddToCartButton({
  product,
  type,
  quantity = 1,
  variantId
}: {
  product: Product,
  type: "grid" | "list" | "productDetails" | "profileWishlist",
  quantity?: number,
  variantId?: string
}) {
  const { addItem, removeItem, items } = useCartStore();
  const { data: session } = useSession();
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [adding, setAdding] = useState(false);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2800);
  };

  const handleAddToCart = async () => {
    if (adding) return;
    setAdding(true);

    // Check stock availability
    const stockCheck = await checkStock(product.id);
    if (!stockCheck.success || !stockCheck.data) {
      triggerToast('Unable to verify stock. Please try again.');
      setAdding(false);
      return;
    }

    // Check current quantity in cart
    const currentInCart = items.find(i => i.id === product.id)?.quantity || 0;
    const totalRequested = currentInCart + quantity;

    if (totalRequested > stockCheck.data.available) {
      const remaining = stockCheck.data.available - currentInCart;
      if (remaining <= 0) {
        triggerToast(`This item is out of stock. You already have ${currentInCart} in your cart.`);
      } else {
        triggerToast(`Only ${stockCheck.data.available} available. You have ${currentInCart} in cart. Can add ${remaining} more.`);
      }
      setAdding(false);
      return;
    }

    const cartItem = {
      id: product.id,
      name: product.name,
      price: `Rs. ${product.price}`,
      priceValue: typeof product.price === 'number' ? product.price : parseFloat(String(product.price)),
      image: product.images?.[0]?.url || '/placeholder-product.svg',
      category: product.categories && product.categories.length > 0
        ? product.categories[0].category.name
        : 'Uncategorized',
      slug: product.slug,
    };

    if (session?.user) {
      // Authenticated: Optimistic update + backend sync
      const tempId = `temp-${Date.now()}-${product.id}`;

      // 1. Optimistic update - add to cart immediately
      addItem({ ...cartItem, id: tempId }, quantity);
      triggerToast(`Adding ${quantity > 1 ? `${quantity}x ` : ''}${product.name} to cart...`);

      try {
        // 2. Sync to backend with retry
        const response = await withCartRetry(() => addToCart({
          productId: product.id,
          quantity: quantity,
          variantId: variantId,
        }));

        if (response.success && response.data) {
          // 3. Replace temp item with real backend item
          const backendItem = response.data.items.find(item => item.product.id === product.id);
          removeItem(tempId);
          addItem({ ...cartItem, cartItemId: backendItem?.id }, quantity);
          triggerToast(`${quantity > 1 ? `${quantity}x ` : ''}${product.name} added to cart`);
        } else {
          // 4. Rollback on failure
          removeItem(tempId);
          triggerToast('Failed to add to cart. Please try again.');
        }
      } catch (error) {
        // 5. Rollback on exception
        removeItem(tempId);
        console.error('[Cart] Optimistic update rollback:', error);
        triggerToast('Failed to add to cart. Please try again.');
      }
    } else {
      // Guest users: only update localStorage
      addItem(cartItem, quantity);
      triggerToast(`${quantity > 1 ? `${quantity}x ` : ''}${product.name} added to cart`);
    }

    setAdding(false);
  };

  if (type === "productDetails") {
    return (
      <>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          disabled={!product.inStock || adding}
          onClick={handleAddToCart}
          className="flex-1 bg-ibd-navy text-white font-jaldi font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 will-change-transform"
        >
          <motion.svg
            animate={{ rotate: adding ? 360 : 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
          >
            <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
          </motion.svg>
          {adding ? "Adding..." : product.inStock ? "Add to Cart" : "Out of Stock"}
        </motion.button>
        <Toast message={toastMsg} show={showToast} />
      </>
    )
  }
  else if (type === "profileWishlist") {
    return (
      <>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          disabled={!product.inStock || adding}
          onClick={handleAddToCart}
          className="flex-1 bg-ibd-navy text-white font-jaldi font-bold text-xs py-2 rounded-xl hover:bg-ibd-dark transition-colors duration-300 disabled:opacity-50 will-change-transform"
        >
          {adding ? "Adding..." : "Add to Cart"}
        </motion.button>
        <Toast message={toastMsg} show={showToast} />
      </>
    )
  } else {
    return (
      <>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          onClick={handleAddToCart}
          disabled={!product.inStock || adding}
          className={type === "list" ? ` font-jaldi font-bold text-sm bg-ibd-navy text-white px-5 py-2 rounded-full hover:bg-ibd-dark transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer will-change-transform` : ` text-xs font-jaldi font-bold bg-ibd-light text-ibd-dark px-3 py-1.5 rounded-full hover:bg-ibd-navy hover:text-white transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer will-change-transform`}
        >
          {adding ? "Adding..." : "Add to Cart"}
        </motion.button>
        <Toast message={toastMsg} show={showToast} />
      </>
    );
  }
}, (prev, next) => {
  return prev.product.id === next.product.id &&
         prev.product.inStock === next.product.inStock &&
         prev.type === next.type &&
         prev.quantity === next.quantity;
});

export const QuickAddButton = memo(function QuickAddButton({ product }: { product: Product }) {
  const { addItem, removeItem, items } = useCartStore();
  const { data: session } = useSession();
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [adding, setAdding] = useState(false);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2800);
  };

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (adding) return;
    setAdding(true);

    // Check stock availability
    const stockCheck = await checkStock(product.id);
    if (!stockCheck.success || !stockCheck.data) {
      triggerToast('Unable to verify stock. Please try again.');
      setAdding(false);
      return;
    }

    // Check current quantity in cart
    const currentInCart = items.find(i => i.id === product.id)?.quantity || 0;
    const totalRequested = currentInCart + 1;

    if (totalRequested > stockCheck.data.available) {
      if (currentInCart >= stockCheck.data.available) {
        triggerToast(`Out of stock. You already have ${currentInCart} in your cart.`);
      } else {
        triggerToast(`Only ${stockCheck.data.available} available. You have ${currentInCart} in cart.`);
      }
      setAdding(false);
      return;
    }

    const cartItem = {
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: `Rs. ${product.price}`,
      priceValue: typeof product.price === 'number' ? product.price : parseFloat(String(product.price)),
      image: product.images?.[0]?.url || '/placeholder-product.svg',
      category: product?.categories && product.categories.length > 0
        ? product.categories[0].category.name
        : 'Uncategorized',
    };

    if (session?.user) {
      // Authenticated: Optimistic update + backend sync
      const tempId = `temp-${Date.now()}-${product.id}`;

      // 1. Optimistic update - add to cart immediately
      addItem({ ...cartItem, id: tempId }, 1);
      triggerToast(`Adding ${product.name} to cart...`);

      try {
        // 2. Sync to backend with retry
        const response = await withCartRetry(() => addToCart({
          productId: product.id,
          quantity: 1,
        }));

        if (response.success && response.data) {
          // 3. Replace temp item with real backend item
          const backendItem = response.data.items.find(item => item.product.id === product.id);
          removeItem(tempId);
          addItem({ ...cartItem, cartItemId: backendItem?.id }, 1);
          triggerToast(`${product.name} added to cart`);
        } else {
          // 4. Rollback on failure
          removeItem(tempId);
          triggerToast('Failed to add to cart. Please try again.');
        }
      } catch (error) {
        // 5. Rollback on exception
        removeItem(tempId);
        console.error('[Cart] Optimistic update rollback:', error);
        triggerToast('Failed to add to cart. Please try again.');
      }
    } else {
      // Guest users: only update localStorage
      addItem(cartItem);
      triggerToast(`${product.name} added to cart`);
    }

    setAdding(false);
  };

  return (
    <>
      <motion.button
        whileHover={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.2 }}
        onClick={handleQuickAdd}
        disabled={!product.inStock || adding}
        aria-label={`Quick add ${product.name} to cart`}
        className="flex-1 py-2.5 text-white font-jaldi text-xs tracking-wide border-r border-white/20 transition-colors duration-300 disabled:opacity-50 will-change-transform"
      >
        {adding ? "Adding..." : "Quick Add"}
      </motion.button>
      <Toast message={toastMsg} show={showToast} />
    </>
  )
}, (prev, next) => prev.product.id === next.product.id && prev.product.inStock === next.product.inStock);

export const WishListButton = memo(function WishListButton({ product, type }: { product: Product, type: "grid" | "list" | "productDetails" | "profileWishlist" }) {
  const { addToWishlist, removeFromWishlist, wishlist } = useCartStore();
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [wishlisted, setWishlisted] = useState(false);

  // Check if product is in wishlist on mount and when wishlist changes
  useEffect(() => {
    const isInWishlist = wishlist.some((item) => item.id === product.id);
    setWishlisted(isInWishlist);
  }, [wishlist, product.id]);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2800);
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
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

  if (type === "productDetails") {
    return (
      <>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.93 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          onClick={handleWishlistToggle}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center transition-all duration-300 will-change-transform ${wishlisted ? "border-red-400 bg-red-50 text-red-500" : "border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-400"
            }`}
        >
          <motion.svg
            animate={{ scale: wishlisted ? [1, 1.2, 1] : 1 }}
            transition={{ duration: 0.3 }}
            className="w-5 h-5" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
          </motion.svg>
        </motion.button>
        <Toast message={toastMsg} show={showToast} />
      </>
    )
  }
  else if (type === "profileWishlist") {
    return (
      <>
        <motion.button
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.93 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          onClick={handleWishlistToggle}
          aria-label={`Remove ${product.name} from wishlist`}
          className="w-9 h-9 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-200 transition-all duration-300 will-change-transform"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </motion.button>
        <Toast message={toastMsg} show={showToast} />
      </>
    )
  }
  else {
    return (
      <>
        <motion.button
          whileHover={{
            scale: 1.1,
            backgroundColor: type === "grid" ? "rgba(255, 255, 255, 0.1)" : undefined
          }}
          whileTap={{ scale: 0.93 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          onClick={handleWishlistToggle}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={type === "grid" ? `px-4 py-2.5 transition-colors duration-300 will-change-transform ${wishlisted ? "text-red-500" : "text-white"}` : `p-2 rounded-full border transition-all duration-300 will-change-transform ${wishlisted ? "border-red-400 bg-red-50 text-red-500" : "border-gray-200 hover:border-ibd-navy hover:text-ibd-navy"}`}
        >
          <motion.svg
            animate={{ scale: wishlisted ? [1, 1.2, 1] : 1 }}
            transition={{ duration: 0.3 }}
            className="w-4 h-4"
            fill={wishlisted ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
          </motion.svg>
        </motion.button>
        <Toast message={toastMsg} show={showToast} />
      </>
    )
  }
}, (prev, next) => prev.product.id === next.product.id && prev.type === next.type);
