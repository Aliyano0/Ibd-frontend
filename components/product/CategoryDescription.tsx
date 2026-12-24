"use client";
import { useId, useState } from "react";

/** Three lines on a phone hold about this many letters */
const SHORT_TEXT = 130;

/**
 * A category's text. On phones a long one is cut to three lines, so the products stay in reach. The whole text is
 * always in the HTML (spec 069 P1).
 */
export function CategoryDescription({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const long = text.length > SHORT_TEXT;
  return (
    <div className="mt-3 max-w-2xl font-body text-sm text-white/80">
      <p id={id} className={long && !open ? "line-clamp-3 sm:line-clamp-none" : undefined}>
        {text}
      </p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="inline-flex min-h-11 items-center font-semibold text-white underline sm:hidden"
        >
          {open ? "Read less" : "Read more"}
        </button>
      )}
    </div>
  );
}
