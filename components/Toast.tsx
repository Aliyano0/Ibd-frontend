import { AnimatePresence, motion } from "motion/react";
import { memo } from "react";
import { createPortal } from "react-dom";

type ToastType = 'success' | 'error';

interface ToastProps {
  message: string;
  show: boolean;
  type?: ToastType;
}

export default memo(function Toast({ message, show, type = 'success' }: ToastProps) {
  const isError = type === 'error';

  // Only render portal on client side
  if (typeof window === 'undefined') return null;

  const toastContent = (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
              type: "spring",
              stiffness: 300,
              damping: 25,
              mass: 0.5
            }
          }}
          exit={{
            opacity: 0,
            y: 20,
            scale: 0.95,
            transition: {
              duration: 0.2,
              ease: [0.25, 0.46, 0.45, 0.94]
            }
          }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-ibd-dark text-white font-jaldi text-sm px-5 py-3 rounded-full shadow-xl flex items-center gap-2.5 whitespace-nowrap will-change-transform"
        >
          <motion.svg
            initial={{ scale: 0, rotate: -180 }}
            animate={{
              scale: 1,
              rotate: 0,
              transition: {
                type: "spring",
                stiffness: 400,
                damping: 20,
                delay: 0.1
              }
            }}
            className={`w-4 h-4 shrink-0 ${isError ? 'text-red-400' : 'text-green-400'}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
          >
            {isError ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            )}
          </motion.svg>
          <motion.span
            initial={{ opacity: 0, x: -10 }}
            animate={{
              opacity: 1,
              x: 0,
              transition: {
                duration: 0.3,
                delay: 0.15,
                ease: [0.25, 0.46, 0.45, 0.94]
              }
            }}
          >
            {message}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(toastContent, document.body);
});
