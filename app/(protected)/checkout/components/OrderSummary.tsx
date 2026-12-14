/**
 * Order summary sidebar
 * Displays cart items, pricing breakdown, and promo code input
 */

"use client";

import { cartLineKey } from "@/lib/cartLines";
import { cartKitKey, kitProblem } from "@/lib/cartKits";
import { memo } from "react";
import { formatRs } from "@/lib/shipping";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/store/useCartStore";
import { PromoCodeInput } from "./PromoCodeInput";
import { useGiftWrapTotals } from "@/hooks/useGiftWrapTotals";
import { isLineWrapped } from "@/lib/giftWrap";
import type { CartPricing } from "@/hooks/useCartPricing";
import { LineDealNote, SpendHintNote } from "@/components/cart/PricingNotices";

/** Every number comes from the basket quote through `pricing` (spec 054 FE 4b), or is the regular price if it failed. */
interface OrderSummaryProps {
  pricing: CartPricing;
}

const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";

export const OrderSummary = memo(function OrderSummary({ pricing }: OrderSummaryProps) {
  const { items, kits } = useCartStore();
  const { enabled: giftWrapEnabled } = useGiftWrapTotals();
  const { view, quote, deliveryPending } = pricing;
  const { shippingCost, giftWrapTotal, total } = view;

  return (
    <div className="space-y-5">
      {/* Order Summary */}
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">
          Order Summary
        </h2>

        {/* Cart Items */}
        <div className="space-y-4 mb-5 max-h-64 overflow-y-auto">
          {items.map((item) => {
            const priced = pricing.lineFor(item);
            const regular =
              priced && priced.regularUnitPrice > priced.unitPrice ? priced.regularUnitPrice : null;
            return (
              <div key={cartLineKey(item)} className="flex gap-3">
                <div className="relative w-16 h-20 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                  {item.image ? (
                    <Image src={item.image} alt={item.name} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <svg
                        className="w-8 h-8"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-body text-sm font-bold text-ibd-dark truncate">
                    {item.name}
                  </h3>
                  <p className="font-body text-xs text-gray-500 truncate">{item.category}</p>
                  {item.variantLabel && (
                    <p className="font-body text-xs text-gray-600 truncate mt-0.5">
                      {item.variantLabel}
                    </p>
                  )}
                  {isLineWrapped(item, giftWrapEnabled) && (
                    <p className="font-body text-xs text-amber-800 mt-0.5">
                      🎁 Gift wrapped{item.giftMessage ? ` · “${item.giftMessage}”` : ""}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-body text-xs text-gray-500">Qty: {item.quantity}</span>
                    <span className="font-body text-sm font-bold text-ibd-navy">
                      {regular !== null && (
                        <span className="mr-1.5 text-xs font-normal text-gray-400 line-through">
                          {formatRs(regular * item.quantity)}
                        </span>
                      )}
                      {formatRs(priced?.lineTotal ?? item.priceValue * item.quantity)}
                    </span>
                  </div>
                  <LineDealNote line={priced} />
                </div>
              </div>
            );
          })}
          {kits.map((kit) => {
            const priced = pricing.kitFor(kit);
            const problem = kitProblem(priced);
            const contents = priced
              ? priced.parts
                  .map(
                    (p) => `${p.name}${p.variantName ? ` (${p.variantName})` : ""} × ${p.quantity}`,
                  )
                  .join(", ")
              : (kit.choiceLabels ?? []).join(", ");
            return (
              <div key={`kit:${cartKitKey(kit)}`} className="flex gap-3" data-testid="summary-kit">
                <div className="relative w-16 h-20 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                  {kit.image ? (
                    <Image src={kit.image} alt={kit.name} fill className="object-cover" />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-body text-sm font-bold text-ibd-dark truncate">{kit.name}</h3>
                  <p className="font-body text-xs text-green-800">Kit</p>
                  {contents && (
                    <p className="font-body text-xs text-gray-600 line-clamp-2 mt-0.5">
                      {contents}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-body text-xs text-gray-500">Qty: {kit.quantity}</span>
                    <span className="font-body text-sm font-bold text-ibd-navy">
                      {formatRs(priced?.lineTotal || kit.price * kit.quantity)}
                    </span>
                  </div>
                  {priced?.saving ? (
                    <p className="font-body text-xs text-green-700 mt-0.5">
                      Kit price: you save {formatRs(priced.saving)}
                    </p>
                  ) : null}
                  {problem && (
                    <p role="alert" className="font-body text-xs text-amber-900 mt-0.5">
                      {problem}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Edit Cart Link */}
        <Link
          href="/cart"
          className="font-body text-xs text-ibd-navy hover:underline flex items-center gap-1 mb-5"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
            />
          </svg>
          Edit Cart
        </Link>

        {/* Price Breakdown */}
        <div
          className={`border-t border-gray-100 pt-4 space-y-2.5 transition-opacity ${pricing.updating ? "opacity-60" : ""}`}
        >
          <div className="flex items-center justify-between font-body text-sm">
            <span className="text-gray-600">Subtotal</span>
            <span className="text-ibd-dark">{formatRs(view.subtotal)}</span>
          </div>
          {view.itemSavings > 0 && (
            <p className="font-body text-xs text-green-700 -mt-1">
              Includes {formatRs(view.itemSavings)} off with sale and quantity prices
            </p>
          )}

          <div className="flex items-center justify-between font-body text-sm">
            <span className="text-gray-600">Shipping</span>
            <span className="text-ibd-dark">
              {deliveryPending
                ? "Select a province"
                : shippingCost === 0
                  ? "Free"
                  : formatRs(shippingCost)}
            </span>
          </div>

          {giftWrapTotal > 0 && (
            <div className="flex items-center justify-between font-body text-sm">
              <span className="text-gray-600">Gift wrap</span>
              <span className="text-ibd-dark">{formatRs(giftWrapTotal)}</span>
            </div>
          )}

          {view.discount > 0 && (
            <div className="flex items-center justify-between gap-3 font-body text-sm">
              <span className="text-green-600">{view.discountLabel ?? "Discount"}</span>
              <span className="shrink-0 text-green-600">- {formatRs(view.discount)}</span>
            </div>
          )}

          <div className="border-t border-gray-100 pt-2.5 flex items-center justify-between">
            <span className="font-body font-bold text-base text-ibd-dark">
              {deliveryPending ? "Total before delivery" : "Total"}
            </span>
            <span className="font-body font-bold text-lg text-ibd-navy">{formatRs(total)}</span>
          </div>
        </div>
      </div>

      <SpendHintNote hint={quote?.spend.hint} />

      {/* Promo Code */}
      <PromoCodeInput pricing={pricing} />

      {/* Security Badge */}
      <div className="bg-green-50 border border-green-100 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-green-600 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
            />
          </svg>
          <div>
            <p className="font-body text-xs font-bold text-green-900 mb-0.5">Secure Checkout</p>
            <p className="font-body text-xs text-green-700">
              Your information is encrypted and secure
            </p>
          </div>
        </div>
      </div>
    </div>
  );
});
