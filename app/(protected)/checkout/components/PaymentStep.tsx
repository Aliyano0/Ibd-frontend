/**
 * Payment method selection step
 */

'use client';

import { motion } from 'motion/react';
import type { PaymentFormData } from '../types';

interface PaymentStepProps {
  data: PaymentFormData;
  onChange: (method: 'cod' | 'bank_transfer') => void;
  onBack: () => void;
  onNext: () => void;
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.18 } },
};

const sectionCls = 'bg-white rounded-2xl border border-gray-100 shadow-sm p-6';

function StepIcon({ d }: { d: string }) {
  return (
    <svg className="w-4 h-4 text-ibd-navy" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export function PaymentStep({ data, onChange, onBack, onNext }: PaymentStepProps) {
  return (
    <motion.div
      key="payment"
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="space-y-5"
    >
      <div className={sectionCls}>
        <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-5 flex items-center gap-2">
          <StepIcon d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
          Payment Method
        </h2>

        <div className="space-y-3">
          {/* Cash on Delivery */}
          <label
            onClick={() => onChange('cod')}
            className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
              data.method === 'cod'
                ? 'border-ibd-navy bg-ibd-navy/5'
                : 'border-gray-100 hover:border-gray-200'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                data.method === 'cod' ? 'border-ibd-navy' : 'border-gray-300'
              }`}
            >
              {data.method === 'cod' && <div className="w-2.5 h-2.5 rounded-full bg-ibd-navy" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="font-jaldi font-bold text-sm text-ibd-dark">Cash on Delivery</span>
                <span className="font-jaldi text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  Available
                </span>
              </div>
              <p className="font-jaldi text-xs text-gray-500">
                Pay with cash when your order is delivered to your doorstep
              </p>
            </div>
          </label>

          {/* Bank Transfer (Coming Soon) */}
          <label
            className="flex items-start gap-3 p-4 rounded-xl border-2 border-gray-100 opacity-60 cursor-not-allowed"
          >
            <div className="w-5 h-5 rounded-full border-2 border-gray-300 flex items-center justify-center shrink-0 mt-0.5">
              {/* Empty radio button */}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="font-jaldi font-bold text-sm text-gray-600">Bank Transfer</span>
                <span className="font-jaldi text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                  Coming Soon
                </span>
              </div>
              <p className="font-jaldi text-xs text-gray-400">
                Direct bank transfer payment option will be available soon
              </p>
            </div>
          </label>
        </div>

        {/* COD Notice */}
        {data.method === 'cod' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg"
          >
            <div className="flex items-start gap-2">
              <svg
                className="w-4 h-4 text-blue-600 shrink-0 mt-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <p className="font-jaldi text-xs font-bold text-blue-900 mb-0.5">Payment on Delivery</p>
                <p className="font-jaldi text-xs text-blue-700">
                  Please keep the exact amount ready. Our delivery partner will collect payment when your
                  order arrives.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onBack}
          className="px-6 py-3 bg-gray-100 text-gray-700 font-jaldi font-bold text-sm rounded-xl hover:bg-gray-200 transition-all flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to Shipping
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onNext}
          className="px-8 py-3 bg-ibd-navy text-white font-jaldi font-bold text-sm rounded-xl hover:bg-ibd-navy/90 transition-all flex items-center gap-2"
        >
          Review Order
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </motion.button>
      </div>
    </motion.div>
  );
}
