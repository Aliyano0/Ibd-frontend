/**
 * Order summary sidebar
 * Displays cart items, pricing breakdown, and promo code input
 */

'use client';

import { memo } from 'react';
import { formatRs } from "@/lib/shipping";
import Image from 'next/image';
import Link from 'next/link';
import { useCartStore } from '@/store/useCartStore';
import { PromoCodeInput } from './PromoCodeInput';
import { useGiftWrapTotals } from '@/hooks/useGiftWrapTotals';
import { isLineWrapped } from '@/lib/giftWrap';

interface OrderSummaryProps {
  shippingCost: number;
  discount: number;
  total: number;
  onPromoApplied?: () => void;
}

const sectionCls = 'bg-white rounded-2xl border border-gray-100 shadow-sm p-6';

export const OrderSummary = memo(function OrderSummary({
  shippingCost,
  discount,
  total,
  onPromoApplied,
}: OrderSummaryProps) {
  const { items, subtotal } = useCartStore();
  const { enabled: giftWrapEnabled, giftWrapTotal } = useGiftWrapTotals();

  return (
    <div className="space-y-5">
      {/* Order Summary */}
      <div className={sectionCls}>
        <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5">
          Order Summary
        </h2>

        {/* Cart Items */}
        <div className="space-y-4 mb-5 max-h-64 overflow-y-auto">
          {items.map((item) => (
            <div key={item.id} className="flex gap-3">
              <div className="relative w-16 h-20 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                <p className="font-body text-xs text-gray-500 truncate">
                  {item.category}
                </p>
                {item.variantLabel && (
                  <p className="font-body text-xs text-gray-600 truncate mt-0.5">
                    {item.variantLabel}
                  </p>
                )}
                {isLineWrapped(item, giftWrapEnabled) && (
                  <p className="font-body text-xs text-amber-800 mt-0.5">
                    🎁 Gift wrapped{item.giftMessage ? ` · “${item.giftMessage}”` : ''}
                  </p>
                )}
                <div className="flex items-center justify-between mt-1">
                  <span className="font-body text-xs text-gray-500">Qty: {item.quantity}</span>
                  <span className="font-body text-sm font-bold text-ibd-navy">
                    {formatRs((item.priceValue * item.quantity))}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Edit Cart Link */}
        <Link
          href="/cart"
          className="font-body text-xs text-ibd-navy hover:underline flex items-center gap-1 mb-5"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
            />
          </svg>
          Edit Cart
        </Link>

        {/* Price Breakdown */}
        <div className="border-t border-gray-100 pt-4 space-y-2.5">
          <div className="flex items-center justify-between font-body text-sm">
            <span className="text-gray-600">Subtotal</span>
            <span className="text-ibd-dark">{formatRs(subtotal())}</span>
          </div>

          <div className="flex items-center justify-between font-body text-sm">
            <span className="text-gray-600">Shipping</span>
            <span className="text-ibd-dark">
              {shippingCost === 0 ? 'Free' : formatRs(shippingCost)}
            </span>
          </div>

          {giftWrapTotal > 0 && (
            <div className="flex items-center justify-between font-body text-sm">
              <span className="text-gray-600">Gift wrap</span>
              <span className="text-ibd-dark">{formatRs(giftWrapTotal)}</span>
            </div>
          )}

          {discount > 0 && (
            <div className="flex items-center justify-between font-body text-sm">
              <span className="text-green-600">Discount</span>
              <span className="text-green-600">- {formatRs(discount)}</span>
            </div>
          )}

          <div className="border-t border-gray-100 pt-2.5 flex items-center justify-between">
            <span className="font-body font-bold text-base text-ibd-dark">Total</span>
            <span className="font-body font-bold text-lg text-ibd-navy">
              {formatRs(total)}
            </span>
          </div>
        </div>
      </div>

      {/* Promo Code */}
      <PromoCodeInput onApplied={onPromoApplied} />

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
            <p className="font-body text-xs font-bold text-green-900 mb-0.5">
              Secure Checkout
            </p>
            <p className="font-body text-xs text-green-700">
              Your information is encrypted and secure
            </p>
          </div>
        </div>
      </div>
    </div>
  );
});
