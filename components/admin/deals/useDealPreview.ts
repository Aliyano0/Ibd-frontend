"use client";

import { useState } from "react";

/**
 * The "preview before saving" gate shared by the deal forms (frontend spec 054 FE 1 and FE 4).
 *
 * `pricingKey` stands for everything that decides a price or when it applies; `originalKey` is the same for the
 * saved deal (null for a new one). A new deal, or one whose key changed, can be saved only after a preview of the
 * current values was looked at. The browser calculates nothing: the preview comes from the API.
 */
export function useDealPreview<T>({
  pricingKey,
  originalKey,
  load,
  fallbackMessage,
}: {
  pricingKey: string;
  originalKey: string | null;
  load: () => Promise<{ success: boolean; message?: string; data?: T }>;
  fallbackMessage: string;
}) {
  const [preview, setPreview] = useState<{ key: string; data: T } | null>(null);
  const [previewing, setPreviewing] = useState(false);

  const needsPreview = originalKey === null || originalKey !== pricingKey;
  const isCurrent = preview?.key === pricingKey;

  /** Returns an error message, or "" when the preview loaded. */
  const run = async (): Promise<string> => {
    setPreviewing(true);
    try {
      const answer = await load();
      if (answer.success && answer.data) {
        setPreview({ key: pricingKey, data: answer.data });
        return "";
      }
      return answer.message || fallbackMessage;
    } catch {
      return `${fallbackMessage} Try again.`;
    } finally {
      setPreviewing(false);
    }
  };

  return { preview, previewing, needsPreview, isCurrent, run };
}
