'use client';

import { motion } from 'motion/react';

export default function AnnouncementBanner() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="bg-gradient-to-r from-ibd-navy to-ibd-dark text-white py-2.5 px-4 text-center relative overflow-hidden"
    >
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-5">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>

      <div className="relative flex items-center justify-center gap-2 font-jaldi text-sm md:text-base">
        <svg
          className="w-4 h-4 md:w-5 md:h-5 text-amber-300 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
          />
        </svg>
        <span className="font-bold">Currently delivering in Karachi only</span>
        <span className="hidden sm:inline text-white/90">•</span>
        <span className="hidden sm:inline text-emerald-300 font-semibold">Free standard delivery</span>
        <span className="hidden md:inline text-white/90">•</span>
        <span className="hidden md:inline text-white/90">More cities coming soon</span>
      </div>
    </motion.div>
  );
}
