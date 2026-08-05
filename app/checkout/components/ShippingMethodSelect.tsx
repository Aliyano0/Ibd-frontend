/**
 * Shipping method selection component
 */

'use client';

import { motion } from 'motion/react';
import type { ShippingMethod } from '@/types/api';

interface ShippingMethodSelectProps {
  methods: ShippingMethod[];
  selectedId: string;
  loading: boolean;
  error: string | null;
  onSelect: (id: string) => void;
}

const sectionCls = 'bg-white rounded-2xl border border-gray-100 shadow-sm p-6';

function StepIcon({ d }: { d: string }) {
  return (
    <svg className="w-4 h-4 text-ibd-navy" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export function ShippingMethodSelect({
  methods,
  selectedId,
  loading,
  error,
  onSelect,
}: ShippingMethodSelectProps) {
  if (loading) {
    return (
      <div className={sectionCls}>
        <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          Shipping Method
        </h2>
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-gray-200 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={sectionCls}>
        <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          Shipping Method
        </h2>
        <div className="text-center py-8">
          <p className="font-jaldi text-sm text-red-500">{error}</p>
        </div>
      </div>
    );
  }

  if (methods.length === 0) {
    return (
      <div className={sectionCls}>
        <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
          <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          Shipping Method
        </h2>
        <div className="text-center py-8">
          <p className="font-jaldi text-sm text-gray-500">No shipping methods available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={sectionCls}>
      <h2 className="font-jaldi font-bold text-sm uppercase tracking-widest text-ibd-dark mb-4 flex items-center gap-2">
        <StepIcon d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
        Shipping Method
      </h2>

      <div className="space-y-2.5">
        {methods.map((method) => (
          <motion.label
            key={method.id}
            whileHover={{ scale: 1.01 }}
            onClick={() => onSelect(method.id)}
            className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
              selectedId === method.id
                ? 'border-ibd-navy bg-ibd-navy/5'
                : 'border-gray-100 hover:border-gray-200'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                selectedId === method.id ? 'border-ibd-navy' : 'border-gray-300'
              }`}
            >
              {selectedId === method.id && <div className="w-2 h-2 rounded-full bg-ibd-navy" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-jaldi font-bold text-sm text-ibd-dark">{method.name}</span>
                <span className="font-jaldi font-bold text-sm text-ibd-navy">
                  {method.baseCost === 0 ? 'Free' : `Rs. ${method.baseCost.toLocaleString()}`}
                </span>
              </div>
              <div className="flex items-center justify-between mt-0.5">
                <span className="font-jaldi text-xs text-gray-400">{method.duration}</span>
                {method.description && (
                  <span className="font-jaldi text-xs text-gray-500">{method.description}</span>
                )}
              </div>
            </div>
          </motion.label>
        ))}
      </div>
    </div>
  );
}
