import Link from "next/link";
import { formatRs } from "@/lib/shipping";
import { needsOption } from "@/lib/variantOptions";
import { useState, memo, useEffect } from "react";
import { useSession } from "next-auth/react";
import type { Product } from "@/types/api";
import { useCartStore } from "@/store/useCartStore";
import { addToCart } from "@/app/actions/cart";
import { addWishlistItem, removeWishlistItem } from "@/app/actions/user";
import { checkStock } from "@/app/actions/products";
import { withCartRetry } from "@/lib/retry";
import { pendingAdds, settleAdd } from "@/lib/pendingAdds";
import { toast } from "sonner";
import { motion } from "motion/react";
import QuickViewModal from "./product/QuickViewModal";
import { PIXEL_CURRENCY, pixelValue, trackAddToCart, trackPixel } from "@/lib/metaPixel";

export const AddToCartButton = memo(
  function AddToCartButton({
    product,
    type,
    quantity = 1,
    variantId,
    variantPrice,
    variantStock,
    variantLabel,
    giftWrap,
    giftMessage,
    onAddSuccess,
    optionRequired,
    optionsLoading = false,
  }: {
    product: Product;
    type: "grid" | "list" | "productDetails" | "profileWishlist";
    quantity?: number;
    variantId?: string;
    /** Price of the selected variant — used for the cart line so guests see the variant price */
    variantPrice?: number;
    /** Stock of the selected variant — enables variant-level stock guarding */
    variantStock?: number;
    /** Human-readable variant info (e.g. "Color: Red") shown on the cart line */
    variantLabel?: string;
    /** Gift wrap for this line (spec 045 Phase 5) — only offered on the product page */
    giftWrap?: boolean;
    giftMessage?: string;
    /** Callback fired after successfully adding to cart (e.g., to close a modal) */
    onAddSuccess?: () => void;
    /** Set by a page that has loaded the options: its answer replaces what the listing said */
    optionRequired?: boolean;
    /** The options are still loading, so nothing can be added yet */
    optionsLoading?: boolean;
  }) {
    const { addItem, removeItem, items } = useCartStore();
    const { data: session } = useSession();
    const [adding, setAdding] = useState(false);
    // The stock check can know about options that an older listing or saved wishlist does not
    const [serverNeedsOption, setServerNeedsOption] = useState(false);
    const [chooserOpen, setChooserOpen] = useState(false);
    // Stays mounted after the first open so the closing animation can play
    const [chooserMounted, setChooserMounted] = useState(false);

    // Spec 048: a product with sizes or colours goes in the cart only with one chosen
    const mustChoose = !variantId && (optionRequired ?? needsOption(product));

    const openChooser = () => {
      setChooserMounted(true);
      setChooserOpen(true);
    };

    const handleAddToCart = async () => {
      if (adding || optionsLoading || mustChoose) return;
      setAdding(true);

      const currentInCart =
        items.find(
          (i) => i.id === product.id && (i.variantId ?? undefined) === (variantId ?? undefined),
        )?.quantity || 0;
      const totalRequested = currentInCart + quantity;

      if (variantId && variantStock !== undefined) {
        // Variant selected: the variant's stock is authoritative
        if (variantStock <= 0) {
          toast.error("This variant is out of stock.");
          setAdding(false);
          return;
        }
        if (totalRequested > variantStock) {
          const remaining = variantStock - currentInCart;
          if (remaining <= 0) {
            toast.error(
              `Only ${variantStock} available for this variant. You already have ${currentInCart} in your cart.`,
            );
          } else {
            toast.error(
              `Only ${variantStock} available for this variant. You can add ${remaining} more.`,
            );
          }
          setAdding(false);
          return;
        }
      } else {
        // No variant: fall back to the product-level stock check
        const stockCheck = await checkStock(product.id).catch(() => null); // null: no answer
        if (!stockCheck?.success || !stockCheck.data) {
          toast.error("Unable to verify stock. Please try again.");
          setAdding(false);
          return;
        }

        if (stockCheck.data.requiresOption) {
          setAdding(false);
          if (type === "grid" || type === "list") {
            setServerNeedsOption(true);
            openChooser();
          } else if (type === "profileWishlist") {
            setServerNeedsOption(true);
            toast.error(`Choose an option for ${product.name} first.`);
          } else {
            toast.error(
              `Choose an option for ${product.name} first. Refresh the page if you don't see any.`,
            );
          }
          return;
        }

        if (totalRequested > stockCheck.data.available) {
          const remaining = stockCheck.data.available - currentInCart;
          if (remaining <= 0) {
            toast.error(
              `This item is out of stock. You already have ${currentInCart} in your cart.`,
            );
          } else {
            toast.error(
              `Only ${stockCheck.data.available} available. You have ${currentInCart} in cart. Can add ${remaining} more.`,
            );
          }
          setAdding(false);
          return;
        }
      }

      const effectivePrice =
        variantPrice ??
        (typeof product.price === "number" ? product.price : parseFloat(String(product.price)));

      const cartItem = {
        id: product.id,
        name: product.name,
        price: formatRs(effectivePrice),
        priceValue: effectivePrice,
        image: product.images?.[0]?.url || "/placeholder-product.svg",
        category:
          product.categories && product.categories.length > 0
            ? product.categories[0].category.name
            : "Uncategorized",
        slug: product.slug,
        variantId: variantId,
        variantLabel: variantLabel,
        giftWrapAvailable: product.giftWrapAvailable !== false,
        ...(giftWrap ? { giftWrap: true, giftMessage: giftMessage || undefined } : {}),
      };

      if (session?.user) {
        // Authenticated: Optimistic update + backend sync
        const tempId = `temp-${Date.now()}-${product.id}`;

        // 1. Optimistic update - add to cart immediately
        pendingAdds.add(tempId);
        addItem({ ...cartItem, id: tempId }, quantity);
        toast.loading(`Adding ${quantity > 1 ? `${quantity}x ` : ""}${product.name} to cart...`, {
          id: tempId,
        });

        try {
          // 2. Sync to backend with retry
          const response = await withCartRetry(() =>
            addToCart({
              productId: product.id,
              quantity: quantity,
              variantId: variantId,
              ...(giftWrap ? { giftWrap: true, giftMessage: giftMessage || null } : {}),
            }),
          );

          if (response.success && response.data) {
            // 3. Replace temp item with real backend item (match by product + variant)
            const backendItem = response.data.items.find(
              (item) =>
                item.product.id === product.id &&
                (item.variantId ?? undefined) === (variantId ?? undefined),
            );
            // The shopper may have deleted the line, or changed its quantity, while it was being saved
            const wanted =
              useCartStore.getState().items.find((i) => i.id === tempId)?.quantity ?? 0;
            removeItem(tempId, variantId);
            if (wanted > 0) addItem({ ...cartItem, cartItemId: backendItem?.id }, wanted);
            const settled = backendItem
              ? await settleAdd(backendItem, quantity, wanted)
              : { success: true };
            if (!settled.success) {
              toast.error("Your cart could not be updated. Please check it before checkout.", {
                id: tempId,
              });
            } else if (wanted > 0) {
              toast.success(`${wanted > 1 ? `${wanted}x ` : ""}${product.name} added to cart`, {
                id: tempId,
              });
              trackAddToCart(
                { id: product.id, name: product.name, category: cartItem.category },
                quantity,
                effectivePrice,
              );
            } else {
              toast.dismiss(tempId);
            }
            onAddSuccess?.();
          } else {
            // 4. Rollback on failure
            removeItem(tempId, variantId);
            toast.error("Failed to add to cart. Please try again.", { id: tempId });
          }
        } catch (error) {
          // 5. Rollback on exception
          removeItem(tempId, variantId);
          console.error("[Cart] Optimistic update rollback:", error);
          toast.error("Failed to add to cart. Please try again.", { id: tempId });
        } finally {
          pendingAdds.delete(tempId);
        }
      } else {
        // Guest users: only update localStorage
        addItem(cartItem, quantity);
        toast.success(`${quantity > 1 ? `${quantity}x ` : ""}${product.name} added to cart`);
        trackAddToCart(
          { id: product.id, name: product.name, category: cartItem.category },
          quantity,
          effectivePrice,
        );
        onAddSuccess?.();
      }

      setAdding(false);
    };

    if (type === "productDetails") {
      return (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          disabled={!product.inStock || adding || optionsLoading || mustChoose}
          onClick={handleAddToCart}
          className="flex-1 bg-ibd-navy text-white font-body font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 will-change-transform"
        >
          <motion.svg
            animate={{ rotate: adding ? 360 : 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
          </motion.svg>
          {adding
            ? "Adding..."
            : !product.inStock
              ? "Out of Stock"
              : optionsLoading
                ? "Loading options..."
                : mustChoose
                  ? "Select an option"
                  : "Add to Cart"}
        </motion.button>
      );
    } else if (type === "profileWishlist") {
      if (mustChoose || serverNeedsOption) {
        return (
          <Link
            href={`/product/${product.slug}`}
            className="flex-1 text-center bg-ibd-navy text-white font-body font-bold text-xs py-2 rounded-xl hover:bg-ibd-dark transition-colors duration-300"
          >
            Choose options
          </Link>
        );
      }
      return (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          disabled={!product.inStock || adding}
          onClick={handleAddToCart}
          className="flex-1 bg-ibd-navy text-white font-body font-bold text-xs py-2 rounded-xl hover:bg-ibd-dark transition-colors duration-300 disabled:opacity-50 will-change-transform"
        >
          {adding ? "Adding..." : "Add to Cart"}
        </motion.button>
      );
    } else {
      const choose = mustChoose || serverNeedsOption;
      return (
        <>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
            onClick={choose ? openChooser : handleAddToCart}
            disabled={!product.inStock || adding}
            aria-haspopup={choose ? "dialog" : undefined}
            className={
              type === "list"
                ? ` font-body font-bold text-sm whitespace-nowrap bg-ibd-navy text-white px-5 py-2 rounded-full hover:bg-ibd-dark transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer will-change-transform`
                : ` text-xs font-body font-bold whitespace-nowrap bg-ibd-light text-ibd-dark px-1 sm:px-3 py-1.5 rounded-full hover:bg-ibd-navy hover:text-white transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer will-change-transform`
            }
          >
            {adding ? "Adding..." : choose ? "Choose options" : "Add to Cart"}
          </motion.button>
          {chooserMounted && (
            <QuickViewModal
              product={product}
              isOpen={chooserOpen}
              onClose={() => setChooserOpen(false)}
            />
          )}
        </>
      );
    }
  },
  (prev, next) => {
    return (
      prev.product.id === next.product.id &&
      prev.product.inStock === next.product.inStock &&
      prev.product.variantOptions === next.product.variantOptions &&
      prev.optionRequired === next.optionRequired &&
      prev.optionsLoading === next.optionsLoading &&
      prev.type === next.type &&
      prev.quantity === next.quantity &&
      prev.variantId === next.variantId &&
      prev.variantPrice === next.variantPrice &&
      prev.variantStock === next.variantStock &&
      prev.variantLabel === next.variantLabel &&
      prev.giftWrap === next.giftWrap &&
      prev.giftMessage === next.giftMessage
    );
  },
);

export const QuickAddButton = memo(
  function QuickAddButton({ product }: { product: Product }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    // Keep the modal mounted after the first open so AnimatePresence can play exit animations
    const [hasOpened, setHasOpened] = useState(false);

    const handleQuickView = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      setIsModalOpen(true);
      setHasOpened(true);
    };

    return (
      <>
        <motion.button
          whileHover={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.2 }}
          onClick={handleQuickView}
          aria-haspopup="dialog"
          aria-label={`Quick view ${product.name}`}
          className="flex-1 py-2.5 text-white font-body text-xs tracking-wide border-r border-white/20 transition-colors duration-300 will-change-transform"
        >
          Quick View
        </motion.button>

        {/* Lazy load modal only when needed */}
        {hasOpened && (
          <QuickViewModal
            product={product}
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
          />
        )}
      </>
    );
  },
  (prev, next) =>
    prev.product.id === next.product.id && prev.product.inStock === next.product.inStock,
);

export const WishListButton = memo(
  function WishListButton({
    product,
    type,
  }: {
    product: Product;
    type: "grid" | "list" | "productDetails" | "profileWishlist";
  }) {
    const { addToWishlist, removeFromWishlist, wishlist } = useCartStore();
    const { data: session } = useSession();
    const [wishlisted, setWishlisted] = useState(false);

    // Check if product is in wishlist on mount and when wishlist changes
    useEffect(() => {
      const isInWishlist = wishlist.some((item) => item.id === product.id);
      setWishlisted(isInWishlist);
    }, [wishlist, product.id]);

    const handleWishlistToggle = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      const isInWishlist = wishlist.some((item) => item.id === product.id);
      if (isInWishlist) {
        removeFromWishlist(product.id);
        setWishlisted(false);
        toast.success("Removed from wishlist");
        // Signed-in customers are server-backed (Spec 040 §7); guests stay local.
        // Fire-and-forget: the optimistic local update is the UX, and a failure
        // simply re-syncs on the next login.
        if (session?.user && product.id) {
          void removeWishlistItem(product.id).catch(() => {});
        }
      } else {
        setWishlisted(true);
        addToWishlist(product);
        toast.success("Added to wishlist");
        trackPixel("AddToWishlist", {
          content_type: "product",
          content_ids: [product.id],
          content_name: product.name,
          value: pixelValue(product.price),
          currency: PIXEL_CURRENCY,
        });
        if (session?.user && product.id) {
          void addWishlistItem(product.id).catch(() => {});
        }
      }
    };

    if (type === "productDetails") {
      return (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.93 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          onClick={handleWishlistToggle}
          aria-label={
            wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`
          }
          className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center transition-all duration-300 will-change-transform ${
            wishlisted
              ? "border-red-400 bg-red-50 text-red-500"
              : "border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-400"
          }`}
        >
          <motion.svg
            animate={{ scale: wishlisted ? [1, 1.2, 1] : 1 }}
            transition={{ duration: 0.3 }}
            className="w-5 h-5"
            fill={wishlisted ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
            />
          </motion.svg>
        </motion.button>
      );
    } else if (type === "profileWishlist") {
      return (
        <motion.button
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.93 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          onClick={handleWishlistToggle}
          aria-label={`Remove ${product.name} from wishlist`}
          className="w-9 h-9 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-200 transition-all duration-300 will-change-transform"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </motion.button>
      );
    } else {
      return (
        <motion.button
          whileHover={{
            scale: 1.1,
            backgroundColor: type === "grid" ? "rgba(255, 255, 255, 0.1)" : undefined,
          }}
          whileTap={{ scale: 0.93 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          onClick={handleWishlistToggle}
          aria-label={
            wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`
          }
          className={
            type === "grid"
              ? `px-4 py-2.5 transition-colors duration-300 will-change-transform ${wishlisted ? "text-red-500" : "text-white"}`
              : `p-2 rounded-full border transition-all duration-300 will-change-transform ${wishlisted ? "border-red-400 bg-red-50 text-red-500" : "border-gray-200 hover:border-ibd-navy hover:text-ibd-navy"}`
          }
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
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
            />
          </motion.svg>
        </motion.button>
      );
    }
  },
  (prev, next) => prev.product.id === next.product.id && prev.type === next.type,
);
