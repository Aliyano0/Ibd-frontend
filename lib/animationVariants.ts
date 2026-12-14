import { type Variants } from "motion/react";

// ─── Animation variants ────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, delay: Math.min(i, 8) * 0.05, ease: "easeOut" as const },
  }),
  exit: { opacity: 0, y: -12, transition: { duration: 0.2 } },
};

const sidebarVariant: Variants = {
  hidden: { x: "-100%", opacity: 0 },
  visible: { x: 0, opacity: 1, transition: { duration: 0.3, ease: "easeOut" as const } },
  exit: { x: "-100%", opacity: 0, transition: { duration: 0.25 } },
};

export { fadeUp, sidebarVariant };
