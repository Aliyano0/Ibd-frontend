"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A `Link` that prefetches only once the pointer is over it (frontend spec 047).
 *
 * Product grids show many cards at once. With the default behaviour every card in view would be
 * prefetched, and on Vercel each prefetch can be a function call — for products the shopper never
 * opens. Waiting for hover keeps most of the speed-up (the pointer usually rests on a card before the
 * click) at a fraction of the calls. Pattern from the Next.js prefetching guide.
 *
 * The header, menus and footer use it too (spec 072 §4.4): they are on every page, and their links made up most of the
 * requests of a visit.
 */
export default function HoverPrefetchLink({ onMouseEnter, ...props }: ComponentProps<typeof Link>) {
  const [active, setActive] = useState(false);

  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onMouseEnter={(event) => {
        setActive(true);
        onMouseEnter?.(event);
      }}
    />
  );
}
