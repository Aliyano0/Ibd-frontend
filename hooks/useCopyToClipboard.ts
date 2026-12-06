import { useCallback, useEffect, useRef, useState } from "react";

/**
 * "Copy" buttons that say "Copied!" for two seconds (spec 058 F5). Six places wrote this out by hand: the order ID in
 * the customer's and the admin's order, the pending-payment page, the courier tracking number, the bank details at
 * checkout and the new manual order.
 *
 * `copy(text)` resolves to true when the text reached the clipboard, and then `copied` is true for `resetAfterMs`.
 * When it could not (no clipboard in an insecure page, permission refused) it calls `onError` and resolves to false;
 * the caller decides whether to say so. `fallback` tries a hidden text box and `execCommand("copy")` when the page
 * has no clipboard at all (the bank details at checkout do this for older browsers).
 */
export function useCopyToClipboard(resetAfterMs = 2000) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // A button that goes away while it says "Copied!" must not touch its state afterwards
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(
    async (
      text: string,
      handlers: { onSuccess?: () => void; onError?: () => void; fallback?: boolean } = {},
    ): Promise<boolean> => {
      try {
        if (handlers.fallback && !navigator.clipboard?.writeText) {
          const textarea = document.createElement("textarea");
          textarea.value = text;
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand("copy");
          document.body.removeChild(textarea);
        } else {
          await navigator.clipboard.writeText(text);
        }
      } catch {
        handlers.onError?.();
        return false;
      }
      setCopied(true);
      handlers.onSuccess?.();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), resetAfterMs);
      return true;
    },
    [resetAfterMs],
  );

  /** Back to "Copy" at once, for a screen that starts over while it still says "Copied!". */
  const reset = useCallback(() => {
    clearTimeout(timer.current);
    setCopied(false);
  }, []);

  return { copied, copy, reset };
}
