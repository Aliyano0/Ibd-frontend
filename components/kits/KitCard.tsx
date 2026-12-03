"use client";

import Image from "next/image";
import HoverPrefetchLink from "@/components/HoverPrefetchLink";
import { useNow } from "@/hooks/useNow";
import { formatRs } from "@/lib/shipping";
import { kitBuyState, kitContentsText, kitEndsLabel, kitPath } from "@/lib/kitDisplay";
import type { PublicKit } from "@/types/kits";

/** One kit in the `/kits` list: picture, name, contents, set price and what the shopper saves. */
export default function KitCard({ kit, priority = false }: { kit: PublicKit; priority?: boolean }) {
  const now = useNow();
  const state = kitBuyState(kit, now);
  const endsLabel = kitEndsLabel(kit, now);
  const image = kit.images[0];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_2px_12px_rgba(0,0,0,0.08)] transition-shadow duration-300 hover:shadow-[0_8px_32px_rgba(0,0,0,0.16)]">
      <HoverPrefetchLink
        href={kitPath(kit.slug)}
        aria-hidden="true"
        tabIndex={-1}
        className="relative block aspect-4/3 overflow-hidden bg-gray-50"
      >
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : null}
        {kit.saving !== null && (
          <span className="font-body absolute left-3 top-3 rounded-full bg-green-700 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm">
            Save {formatRs(kit.saving)}
          </span>
        )}
      </HoverPrefetchLink>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="font-heading text-xl leading-snug text-ibd-dark">
          <HoverPrefetchLink href={kitPath(kit.slug)} className="hover:text-ibd-navy">
            {kit.name}
          </HoverPrefetchLink>
        </h2>
        <p className="font-body line-clamp-2 text-sm text-ibd-dark/70">{kitContentsText(kit)}</p>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
          <span className="font-body text-lg font-bold text-ibd-navy">{formatRs(kit.price)}</span>
          {kit.saving !== null && (
            <span className="font-body text-sm text-gray-400 line-through">
              {formatRs(kit.singleUnitTotal)}
            </span>
          )}
        </div>
        <div className="font-body flex flex-wrap items-center justify-between gap-2 text-xs">
          {endsLabel && state.kind !== "ended" ? (
            <span className="font-semibold text-amber-800">{endsLabel}</span>
          ) : (
            <span />
          )}
          {state.kind === "unavailable" && (
            <span className="font-semibold text-red-700">Out of stock</span>
          )}
          {state.kind === "ended" && (
            <span className="font-semibold text-red-700">Offer ended</span>
          )}
        </div>
      </div>
    </article>
  );
}
