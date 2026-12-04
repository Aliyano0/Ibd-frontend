/**
 * Global type definitions for the application
 */

interface Window {
  gtag?: (
    command: "config" | "event" | "set",
    targetId: string,
    config?: Record<string, unknown>,
  ) => void;
}
