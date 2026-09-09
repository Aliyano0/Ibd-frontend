// Animation utilities for consistent transitions across Phase 2 components

import { Variants } from "motion/react";

/**
 * Standard transition durations
 */
export const DURATION = {
  fast: 0.15,
  normal: 0.2,
  slow: 0.3,
  slowest: 0.4,
} as const;

/**
 * Standard easing curves
 */
export const EASING = {
  easeInOut: [0.4, 0, 0.2, 1],
  easeOut: [0, 0, 0.2, 1],
  easeIn: [0.4, 0, 1, 1],
  sharp: [0.4, 0, 0.6, 1],
} as const;

/**
 * Modal/Overlay animations
 */
export const modalVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    y: 20,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 20,
    transition: {
      duration: DURATION.fast,
      ease: EASING.easeIn,
    },
  },
};

export const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: DURATION.normal,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: DURATION.fast,
    },
  },
};

/**
 * Slide animations
 */
export const slideUpVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    y: 10,
    transition: {
      duration: DURATION.fast,
      ease: EASING.easeIn,
    },
  },
};

export const slideDownVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: {
      duration: DURATION.fast,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Fade animations
 */
export const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: DURATION.normal,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: DURATION.fast,
    },
  },
};

/**
 * Scale animations
 */
export const scaleVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.9,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    transition: {
      duration: DURATION.fast,
      ease: EASING.easeIn,
    },
  },
};

/**
 * List item stagger animation
 */
export const listContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
};

export const listItemVariants: Variants = {
  hidden: {
    opacity: 0,
    x: -10,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeOut,
    },
  },
};

/**
 * Collapse/Expand animation (for tree views)
 */
export const collapseVariants: Variants = {
  collapsed: {
    opacity: 0,
    height: 0,
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeInOut,
    },
  },
  expanded: {
    opacity: 1,
    height: "auto",
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeInOut,
    },
  },
};

/**
 * Drag overlay animation
 */
export const dragOverlayVariants: Variants = {
  dragging: {
    scale: 1.05,
    opacity: 0.9,
    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
    transition: {
      duration: DURATION.fast,
    },
  },
};

/**
 * Button hover/tap animations
 */
export const buttonTapAnimation = {
  scale: 0.95,
  transition: {
    duration: DURATION.fast,
  },
};

export const buttonHoverAnimation = {
  scale: 1.02,
  transition: {
    duration: DURATION.fast,
  },
};

/**
 * Image loading animation
 */
export const imageLoadVariants: Variants = {
  loading: {
    opacity: 0,
  },
  loaded: {
    opacity: 1,
    transition: {
      duration: DURATION.slow,
      ease: EASING.easeOut,
    },
  },
};

/**
 * Notification/Toast animations
 */
export const toastVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -20,
    scale: 0.95,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: DURATION.normal,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    x: 50,
    transition: {
      duration: DURATION.fast,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Loading spinner animation
 */
export const spinnerVariants: Variants = {
  animate: {
    rotate: 360,
    transition: {
      duration: 1,
      repeat: Infinity,
      ease: "linear",
    },
  },
};

/**
 * Pulse animation (for loading states)
 */
export const pulseVariants: Variants = {
  pulse: {
    scale: [1, 1.05, 1],
    opacity: [1, 0.8, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: EASING.easeInOut,
    },
  },
};

/**
 * Bounce animation (for attention-grabbing elements)
 */
export const bounceVariants: Variants = {
  bounce: {
    y: [0, -10, 0],
    transition: {
      duration: 0.6,
      repeat: 3,
      ease: EASING.easeOut,
    },
  },
};

/**
 * Utility function to create custom spring transitions
 */
export function springTransition(
  stiffness = 300,
  damping = 25,
  mass = 1
) {
  return {
    type: "spring",
    stiffness,
    damping,
    mass,
  };
}

/**
 * Utility function to create custom tween transitions
 */
export function tweenTransition(
  duration = DURATION.normal,
  ease: readonly number[] = EASING.easeInOut
) {
  return {
    type: "tween",
    duration,
    ease,
  };
}
