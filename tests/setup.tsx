import type {
  AnchorHTMLAttributes,
  ComponentType,
  ImgHTMLAttributes,
  PropsWithChildren,
} from "react";
import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Mock Next.js router
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  })),
  usePathname: vi.fn(() => "/"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useParams: vi.fn(() => ({})),
}));

// Mock Next.js Image component
// Shop feature switches (gift wrap …): every feature OFF by default, exactly like a fresh shop. A test that
// needs a feature on overrides this with vi.mocked(getStoreSettings).
vi.mock("@/app/actions/storeSettings", () => ({
  getStoreSettings: vi.fn(async () => ({
    success: true,
    message: "ok",
    data: { features: { giftWrap: false }, giftWrapFee: 200 },
  })),
}));

vi.mock("next/image", () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- test stand-in for next/image
    return <img {...props} />;
  },
}));

// Mock Next.js Link component
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
}));

// Mock NextAuth
vi.mock("next-auth/react", () => ({
  useSession: vi.fn(() => ({
    data: null,
    status: "unauthenticated",
  })),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

// Mock Framer Motion
// Renders motion.<tag> as the real DOM element (<button>, <svg>, <div>...)
// so implicit ARIA roles (e.g. role="button") are preserved in tests,
// while all motion-specific props are stripped before rendering.
// Components are cached per tag name so React sees a stable element type.
vi.mock("motion/react", async () => {
  const { createElement } = await import("react");

  const MOTION_ONLY_PROPS = new Set([
    "animate",
    "initial",
    "exit",
    "whileHover",
    "whileTap",
    "whileInView",
    "whileFocus",
    "whileDrag",
    "variants",
    "transition",
    "layout",
    "layoutId",
    "viewport",
    "drag",
    "dragConstraints",
    "dragElastic",
    "onAnimationComplete",
    "onViewportEnter",
    "onViewportLeave",
    "custom",
  ]);

  const componentCache = new Map<string, ComponentType<PropsWithChildren>>();

  function createMotionComponent(tag: string) {
    function MotionComponent({ children, ...props }: PropsWithChildren) {
      const domProps: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(props)) {
        if (!MOTION_ONLY_PROPS.has(key)) {
          domProps[key] = value;
        }
      }
      return createElement(tag, domProps, children);
    }
    MotionComponent.displayName = `motion.${tag}`;
    return MotionComponent;
  }

  return {
    motion: new Proxy(
      {},
      {
        get: (_target, prop: string) => {
          if (!componentCache.has(prop)) {
            componentCache.set(prop, createMotionComponent(prop));
          }
          return componentCache.get(prop);
        },
      },
    ),
    AnimatePresence: ({ children }: PropsWithChildren) => <>{children}</>,
    // Present so components can call `useReducedMotion()` (spec 041 FE-10 via
    // `app/(protected)/checkout/utils/xpayMotion.ts`). Defaults to `false` — the
    // animated path — and a test that cares can `vi.mocked(useReducedMotion)
    // .mockReturnValue(true)` after importing the mocked module.
    useReducedMotion: vi.fn(() => false),
  };
});

// Mock window.matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock IntersectionObserver
vi.stubGlobal(
  "IntersectionObserver",
  class IntersectionObserver {
    constructor() {}
    disconnect() {}
    observe() {}
    takeRecords() {
      return [];
    }
    unobserve() {}
  },
);

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
vi.stubGlobal("localStorage", localStorageMock);

// Mock ResizeObserver
vi.stubGlobal(
  "ResizeObserver",
  class ResizeObserver {
    constructor() {}
    disconnect() {}
    observe() {}
    unobserve() {}
  },
);

// Suppress console errors in tests (optional)
// global.console.error = vi.fn();
// global.console.warn = vi.fn();
