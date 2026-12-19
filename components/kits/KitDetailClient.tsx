"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useNow } from "@/hooks/useNow";
import { useAddKit } from "@/hooks/useAddKit";
import { formatRs } from "@/lib/shipping";
import { choicesComplete, chosenParts, optionLabel } from "@/lib/cartKits";
import { kitBuyState, kitEndsLabel } from "@/lib/kitDisplay";
import type { KitChoices, PublicKit, PublicKitPart } from "@/types/kits";
import { trackViewContent } from "@/lib/metaPixel";

/**
 * The kit page body (frontend spec 054 FE 5b): pictures, the set price and the true saving, what is in the kit,
 * a picker for each part the shopper chooses, how many kits, and Add to cart. Every figure is the API's.
 */
export default function KitDetailClient({ kit }: { kit: PublicKit }) {
  const now = useNow();
  const { add, adding } = useAddKit();
  const state = kitBuyState(kit, now);
  const endsLabel = kitEndsLabel(kit, now);

  const [choices, setChoices] = useState<KitChoices>({});
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);

  // Meta Pixel ViewContent, once per kit shown (spec 071 §3)
  useEffect(() => {
    trackViewContent({ id: kit.id, name: kit.name, category: "Kits" }, kit.price);
  }, [kit.id, kit.name, kit.price]);

  const complete = choicesComplete(kit, choices);
  const max = state.kind === "ready" ? state.max : 1;
  const missing = chosenParts(kit).filter((part) => !choices[part.id as string]);
  const canAdd = state.kind === "ready" && complete && !adding;
  const image = kit.images[activeImage] ?? kit.images[0];

  const pick = (partId: string, optionId: string) => {
    setChoices((prev) => ({ ...prev, [partId]: optionId }));
    setAdded(false);
  };

  const onAdd = async () => {
    if (!canAdd) return;
    setAdded(await add(kit, choices, quantity));
  };

  return (
    <div className="min-h-screen bg-ibd-cream pb-16">
      <div className="mx-auto max-w-300 px-4 pt-6 sm:px-6">
        <nav
          aria-label="Breadcrumb"
          className="font-body mb-5 flex items-center gap-2 text-xs text-ibd-dark/60 [&_a]:tap-link"
        >
          <Link href="/" className="hover:text-ibd-navy">
            Home
          </Link>
          <span>/</span>
          <Link href="/kits" className="hover:text-ibd-navy">
            Kits
          </Link>
          <span>/</span>
          <span className="truncate text-ibd-dark">{kit.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {/* ── Pictures ── */}
          <div>
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-white shadow-sm">
              {image && (
                <Image
                  src={image}
                  alt={kit.name}
                  fill
                  priority
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              )}
              {kit.saving !== null && (
                <span className="font-body absolute left-3 top-3 rounded-full bg-green-700 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-sm">
                  Save {formatRs(kit.saving)}
                </span>
              )}
            </div>
            {kit.images.length > 1 && (
              <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Kit pictures">
                {kit.images.map((url, i) => (
                  <li key={url} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveImage(i)}
                      aria-label={`Show picture ${i + 1}`}
                      aria-current={i === activeImage}
                      className={`relative h-16 w-16 overflow-hidden rounded-xl border-2 bg-white sm:h-20 sm:w-20 ${
                        i === activeImage ? "border-ibd-navy" : "border-transparent"
                      }`}
                    >
                      <Image src={url} alt="" fill sizes="80px" className="object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* ── Details ── */}
          <div className="min-w-0">
            <h1 className="font-heading text-3xl leading-tight text-ibd-dark sm:text-4xl">
              {kit.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-body text-3xl font-bold text-ibd-navy">
                {formatRs(kit.price)}
              </span>
              {kit.saving !== null && (
                <>
                  <span className="font-body text-lg text-gray-400 line-through">
                    {formatRs(kit.singleUnitTotal)}
                  </span>
                  <span className="font-body rounded-full bg-green-50 px-2.5 py-0.5 text-sm font-bold text-green-800">
                    You save {formatRs(kit.saving)}
                  </span>
                </>
              )}
            </div>
            <p className="font-body mt-1 text-xs text-ibd-dark/60">
              One set price for the whole kit
              {kit.saving !== null ? ", against buying each product separately" : ""}.
            </p>
            {endsLabel && state.kind !== "ended" && (
              <p className="font-body mt-2 text-sm font-semibold text-amber-800">{endsLabel}</p>
            )}

            {kit.description && (
              <p className="font-body mt-5 whitespace-pre-line text-sm leading-relaxed text-ibd-dark/80">
                {kit.description}
              </p>
            )}

            {/* ── What is in the kit ── */}
            <section aria-labelledby="kit-contents" className="mt-7">
              <h2
                id="kit-contents"
                className="font-body mb-3 text-sm font-bold uppercase tracking-widest text-ibd-dark"
              >
                What is in the kit
              </h2>
              <ul className="space-y-3">
                {kit.parts.map((part) => (
                  <PartRow
                    key={part.id ?? part.productId}
                    part={part}
                    selected={part.id ? choices[part.id] : undefined}
                    onPick={pick}
                  />
                ))}
              </ul>
            </section>

            {/* ── Buy ── */}
            <div className="mt-7 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
              {state.kind === "ended" && (
                <p role="status" className="font-body text-sm font-semibold text-red-700">
                  This kit offer has ended.
                </p>
              )}
              {state.kind === "unavailable" && (
                <p role="status" className="font-body text-sm font-semibold text-red-700">
                  This kit is out of stock right now. Its products may still be available one by
                  one.
                </p>
              )}
              {state.kind === "ready" && (
                <>
                  <div className="flex flex-wrap items-center gap-4">
                    <div
                      className="inline-flex items-center gap-1 overflow-hidden rounded-xl border border-gray-200"
                      role="group"
                      aria-label="Number of kits"
                    >
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        aria-label="Decrease quantity"
                        className="flex h-11 w-11 items-center justify-center text-lg font-bold text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                      >
                        −
                      </button>
                      <span
                        aria-live="polite"
                        className="font-body w-10 select-none text-center text-sm font-bold text-ibd-dark"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(max, q + 1))}
                        disabled={quantity >= max}
                        aria-label="Increase quantity"
                        className="flex h-11 w-11 items-center justify-center text-lg font-bold text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={onAdd}
                      disabled={!canAdd}
                      className="font-body min-h-11 flex-1 whitespace-nowrap rounded-xl bg-ibd-navy px-4 text-sm font-bold text-white transition-colors hover:bg-ibd-dark disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {adding ? "Adding..." : complete ? "Add to Cart" : "Choose options"}
                    </button>
                  </div>
                  {!complete && (
                    <p className="font-body mt-3 text-xs text-amber-900">
                      Choose {missing.map((part) => part.productName).join(", ")} above to add this
                      kit.
                    </p>
                  )}
                  {max < 10 && (
                    <p className="font-body mt-3 text-xs text-ibd-dark/60">
                      Only {kit.availableQuantity} {kit.availableQuantity === 1 ? "kit" : "kits"} in
                      stock.
                    </p>
                  )}
                  {added && (
                    <p role="status" className="font-body mt-3 text-sm text-green-800">
                      Added.{" "}
                      <Link href="/cart" className="font-bold underline">
                        View cart
                      </Link>
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One product of the kit: picture, name, how many per kit, and the option fixed or the choice to make. */
function PartRow({
  part,
  selected,
  onPick,
}: {
  part: PublicKitPart;
  selected: string | undefined;
  onPick: (partId: string, optionId: string) => void;
}) {
  const chooses = part.shopperChoosesOption && part.id;
  return (
    <li className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gray-50">
          {part.image && (
            <Image src={part.image} alt="" fill sizes="56px" className="object-cover" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <Link
            href={`/product/${part.productSlug}`}
            className="font-body text-sm font-bold leading-snug text-ibd-dark hover:text-ibd-navy"
          >
            {part.productName}
          </Link>
          <p className="font-body text-xs text-ibd-dark/60">
            {part.quantity} in each kit
            {!chooses && part.variantName ? ` · ${part.variantName}` : ""}
          </p>
        </div>
      </div>
      {chooses && (
        <fieldset className="mt-3">
          <legend className="font-body mb-2 text-xs font-semibold text-ibd-dark">
            Choose for {part.productName}
          </legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={part.productName}>
            {part.options.map((option) => {
              const on = selected === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!option.inStock}
                  onClick={() => onPick(part.id as string, option.id)}
                  className={`font-body min-h-11 rounded-xl border-2 px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    on
                      ? "border-ibd-navy bg-ibd-navy/5 font-bold text-ibd-navy"
                      : "border-gray-200 text-ibd-dark hover:border-gray-300"
                  }`}
                >
                  {optionLabel(option)}
                  {!option.inStock && <span className="ml-1 text-xs">(sold out)</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </li>
  );
}
