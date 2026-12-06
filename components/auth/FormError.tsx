"use client";

import { motion, AnimatePresence } from "motion/react";

const BOX = "flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl";

function Content({ message }: { message: string }) {
  return (
    <>
      <svg
        className="w-4 h-4 text-red-500 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
        />
      </svg>
      <p className="font-body text-sm text-red-700">{message}</p>
    </>
  );
}

/**
 * The red box above an auth form that says what the server answered (spec 058 F2). Nothing is drawn for an empty
 * message. `animated` slides it in and fades it out (sign in, sign up, forgot password); the reset page shows it at once.
 */
export function FormError({ message, animated = true }: { message: string; animated?: boolean }) {
  if (!animated) {
    return message ? (
      <div className={BOX}>
        <Content message={message} />
      </div>
    ) : null;
  }
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className={BOX}
        >
          <Content message={message} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
