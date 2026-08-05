/**
 * Checkout header with breadcrumb and step indicator
 */

'use client';

import Link from 'next/link';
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

  return (
    <div className="bg-ibd-navy py-10">
      <div className="max-w-300 mx-auto px-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 font-jaldi text-xs text-white/60 mb-4">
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
  );
}
