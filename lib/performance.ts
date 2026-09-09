// Performance monitoring utilities for Phase 2 components

/**
 * Measures component render time
 */
export function measureRenderTime(componentName: string, callback: () => void) {
  if (typeof performance === "undefined") return callback();

  const startMark = `${componentName}-render-start`;
  const endMark = `${componentName}-render-end`;
  const measureName = `${componentName}-render`;

  performance.mark(startMark);
  callback();
  performance.mark(endMark);

  try {
    performance.measure(measureName, startMark, endMark);
    const measure = performance.getEntriesByName(measureName)[0];

    if (process.env.NODE_ENV === "development") {
      console.log(`[Performance] ${componentName} rendered in ${measure.duration.toFixed(2)}ms`);
    }

    // Clean up marks
    performance.clearMarks(startMark);
    performance.clearMarks(endMark);
    performance.clearMeasures(measureName);
  } catch (error) {
    console.error("Performance measurement failed:", error);
  }
}

/**
 * Debounce function for expensive operations
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function for frequent events (scroll, resize, drag)
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Lazy load images with Intersection Observer
 */
export function useLazyImage(
  ref: React.RefObject<HTMLImageElement>,
  src: string
) {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && ref.current) {
          ref.current.src = src;
          observer.unobserve(ref.current);
        }
      });
    },
    {
      rootMargin: "50px", // Start loading 50px before visible
    }
  );

  if (ref.current) {
    observer.observe(ref.current);
  }

  return () => {
    if (ref.current) {
      observer.unobserve(ref.current);
    }
  };
}

/**
 * Memoization helper for expensive computations
 */
export function memoize<T extends (...args: any[]) => any>(fn: T): T {
  const cache = new Map();

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key);
    }

    const result = fn(...args);
    cache.set(key, result);

    // Limit cache size to prevent memory leaks
    if (cache.size > 100) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }

    return result;
  }) as T;
}

/**
 * Monitor FPS (Frames Per Second)
 */
export class FPSMonitor {
  private frames: number[] = [];
  private lastTime: number = performance.now();
  private rafId: number | null = null;

  start() {
    const measure = () => {
      const now = performance.now();
      const delta = now - this.lastTime;
      this.lastTime = now;

      const fps = 1000 / delta;
      this.frames.push(fps);

      // Keep only last 60 frames
      if (this.frames.length > 60) {
        this.frames.shift();
      }

      this.rafId = requestAnimationFrame(measure);
    };

    this.rafId = requestAnimationFrame(measure);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  getAverageFPS(): number {
    if (this.frames.length === 0) return 0;
    const sum = this.frames.reduce((acc, fps) => acc + fps, 0);
    return Math.round(sum / this.frames.length);
  }

  getMinFPS(): number {
    if (this.frames.length === 0) return 0;
    return Math.round(Math.min(...this.frames));
  }
}

/**
 * Check if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Virtual scrolling helper for large lists
 */
export function calculateVisibleRange(
  scrollTop: number,
  containerHeight: number,
  itemHeight: number,
  totalItems: number,
  overscan: number = 3
): { start: number; end: number } {
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(containerHeight / itemHeight);
  const end = Math.min(totalItems, start + visibleCount + overscan * 2);

  return { start, end };
}

/**
 * Image optimization helper
 */
export function getOptimizedImageUrl(
  url: string,
  width: number,
  quality: number = 75
): string {
  // For Next.js Image component - let it handle optimization
  // This is a placeholder for custom CDN optimization if needed
  return url;
}

/**
 * Bundle size analyzer (development only)
 */
export function logBundleSize(componentName: string, size: number) {
  if (process.env.NODE_ENV === "development") {
    console.log(
      `[Bundle Size] ${componentName}: ${(size / 1024).toFixed(2)} KB`
    );
  }
}

/**
 * Check if device is low-end
 */
export function isLowEndDevice(): boolean {
  if (typeof navigator === "undefined") return false;

  // Check for memory constraint
  const memory = (navigator as any).deviceMemory;
  if (memory && memory < 4) return true;

  // Check for hardware concurrency (CPU cores)
  const cores = navigator.hardwareConcurrency;
  if (cores && cores < 4) return true;

  // Check for slow connection
  const connection = (navigator as any).connection;
  if (connection) {
    const effectiveType = connection.effectiveType;
    if (effectiveType === "slow-2g" || effectiveType === "2g") return true;
  }

  return false;
}

/**
 * Adaptive loading strategy
 */
export function getAdaptiveConfig() {
  const isLowEnd = isLowEndDevice();
  const reduceMotion = prefersReducedMotion();

  return {
    maxImages: isLowEnd ? 5 : 10,
    enableAnimations: !reduceMotion && !isLowEnd,
    imageQuality: isLowEnd ? 60 : 80,
    enableLazyLoading: true,
    enableVirtualScrolling: isLowEnd,
    debounceDelay: isLowEnd ? 500 : 300,
  };
}

/**
 * Memory usage monitor (for development)
 */
export function logMemoryUsage(label: string) {
  if (
    process.env.NODE_ENV === "development" &&
    typeof performance !== "undefined" &&
    (performance as any).memory
  ) {
    const memory = (performance as any).memory;
    console.log(`[Memory] ${label}:`, {
      used: `${(memory.usedJSHeapSize / 1048576).toFixed(2)} MB`,
      total: `${(memory.totalJSHeapSize / 1048576).toFixed(2)} MB`,
      limit: `${(memory.jsHeapSizeLimit / 1048576).toFixed(2)} MB`,
    });
  }
}
