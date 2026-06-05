import { AnimatePresence } from "motion/react";
import {motion} from "motion/react";

// ── Toast notification ─────────────────────────────────────────
export default function Toast({ message, show }: { message: string; show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ duration: 0.25, ease: "easeOut" as const }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-ibd-dark text-white font-jaldi text-sm px-5 py-3 rounded-full shadow-xl flex items-center gap-2.5 whitespace-nowrap"
        >
          <svg className="w-4 h-4 text-green-400 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}