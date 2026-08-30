/**
 * Checkout header with breadcrumb, step indicator, and mini cart preview
 */

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { useCartStore } from '@/store/useCartStore';
import type { CheckoutStep } from '../types';

interface CheckoutHeaderProps {
  step: CheckoutStep;
}

const STEPS = [
  { id: 'shipping' as CheckoutStep, label: 'Shipping', num: 1 },
  { id: 'payment' as CheckoutStep, label: 'Payment', num: 2 },
  { id: 'review' as CheckoutStep, label: 'Review', num: 3 },
];

export function CheckoutHeader({ step }: CheckoutHeaderProps) {
  const currentStepIndex = STEPS.findIndex((s) => s.id === step);
  const { items, subtotal } = useCartStore();
  const [showCartPreview, setShowCartPreview] = useState(false);

  return (
    <div className="bg-ibd-navy">
      <div className="py-10">
        <div className="max-w-300 mx-auto px-6">
          {/* Top Bar with Breadcrumb and Cart Button */}
          <div className="flex items-center justify-between mb-4">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 font-jaldi text-xs text-white/60">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <span>/</span>
              <Link href="/cart" className="hover:text-white transition-colors">
                Cart
              </Link>
              <span>/</span>
              <span className="text-white">Checkout</span>
            </nav>

            {/* Cart Preview Toggle Button */}
            <button
              onClick={() => setShowCartPreview(!showCartPreview)}
              className="flex items-center gap-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              <div className="text-left">
                <p className="font-jaldi text-xs font-bold text-white">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </p>
                <p className="font-jaldi text-xs text-white/70">
                  Rs. {subtotal().toLocaleString()}
                </p>
              </div>
              <svg
                className={`w-3 h-3 text-white transition-transform ${showCartPreview ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Title */}
          <h1 className="font-jacquesShadow text-white text-3xl md:text-4xl tracking-widest uppercase mb-5">
            Checkout
          </h1>

          {/* Step Indicator */}
          <div className="flex items-center gap-0">
            {STEPS.map((s, i) => {
              const isActive = s.id === step;
              const isDone = currentStepIndex > i;

              return (
                <div key={s.id} className="flex items-center">
                  <div className="flex items-center gap-2">
                    {/* Step Circle */}
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-jaldi font-bold text-xs transition-all duration-300 ${
                        isDone
                          ? 'bg-green-400 text-white'
                          : isActive
                          ? 'bg-white text-ibd-navy'
                          : 'bg-white/20 text-white/60'
                      }`}
                    >
                      {isDone ? (
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M4.5 12.75l6 6 9-13.5"
                          />
                        </svg>
                      ) : (
                        s.num
                      )}
                    </div>

                    {/* Step Label */}
                    <span
                      className={`font-jaldi text-xs font-bold hidden sm:block ${
                        isActive ? 'text-white' : 'text-white/50'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>

                  {/* Connector Line */}
                  {i < STEPS.length - 1 && (
                    <div
                      className={`w-12 sm:w-20 h-0.5 mx-3 rounded-full transition-all duration-300 ${
                        isDone ? 'bg-green-400' : 'bg-white/20'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Expandable Cart Preview */}
      <AnimatePresence>
        {showCartPreview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="border-t border-white/10 bg-ibd-navy/50 overflow-hidden"
          >
            <div className="max-w-300 mx-auto px-6 py-4">
              <div className="grid gap-3 max-h-64 overflow-y-auto">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 bg-white/5 hover:bg-white/10 p-3 rounded-lg transition-colors"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-jaldi text-sm text-white truncate">
                        {item.name}
                      </p>
                      <p className="font-jaldi text-xs text-white/60">
                        Qty: {item.quantity} × Rs. {item.priceValue.toLocaleString()}
                      </p>
                    </div>
                    <p className="font-jaldi text-sm font-bold text-white">
                      Rs. {(item.priceValue * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="font-jaldi text-sm font-bold text-white">
                  Subtotal
                </span>
                <span className="font-jaldi text-lg font-bold text-white">
                  Rs. {subtotal().toLocaleString()}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
