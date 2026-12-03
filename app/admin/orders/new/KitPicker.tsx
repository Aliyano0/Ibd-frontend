"use client";

import { useEffect, useState } from "react";
import { Minus, Package, Plus, X } from "lucide-react";
import { getKits } from "@/app/actions/kits";
import { formatRs } from "@/lib/shipping";
import { choicesComplete, chosenParts, optionLabel } from "@/lib/cartKits";
import { kitContentsText, liveKits } from "@/lib/kitDisplay";
import { manualKitKey, maxKitQuantity, type ManualDraftKit } from "@/lib/manualOrder";
import type { PublicKit, QuoteKit } from "@/types/kits";

/**
 * Kits on the manual-order form (frontend spec 054 FE 5c). Staff pick a live kit, choose the option for every part the
 * shopper would choose, and set how many. A kit is sold at its set price: there is no price field, no gift wrap, and
 * no deal or discount works on it (backend rule), so the line only shows what the server says (price, saving, stock).
 */
export default function KitPicker({
  kits,
  onChange,
  errors,
  quoteKits,
}: {
  kits: ManualDraftKit[];
  onChange: (kits: ManualDraftKit[]) => void;
  errors: Record<string, string>;
  /** The server's answer for each kit line it priced, by the form's kit key */
  quoteKits: Record<string, QuoteKit>;
}) {
  // `undefined` while loading; an empty list when none is on sale (or the Kits switch is off).
  const [available, setAvailable] = useState<PublicKit[] | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await getKits();
        if (cancelled) return;
        if (response.success && response.data) {
          setAvailable(liveKits(response.data.kits, Date.now()));
        } else {
          setLoadError(true);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const update = (key: string, patch: Partial<ManualDraftKit>) =>
    onChange(kits.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const add = () => {
    const kit = available?.find((candidate) => candidate.id === selected);
    if (!kit) return;
    // Same kit, nothing to choose: it is one line, so add another kit to it.
    const existing = chosenParts(kit).length === 0 ? kits.find((l) => l.kit.id === kit.id) : null;
    if (existing) {
      update(existing.key, { quantity: Math.min(existing.quantity + 1, maxKitQuantity(kit)) });
    } else {
      onChange([
        ...kits,
        {
          key: `${manualKitKey(kit, {})}#${Date.now().toString(36)}`,
          kit,
          choices: {},
          quantity: 1,
        },
      ]);
    }
    setSelected("");
  };

  // Nothing to offer: say so quietly while loading or failing, and hide the section when no kit is on sale and none
  // has been added (a kit already on the form stays visible so staff can remove it).
  if (available !== undefined && available.length === 0 && kits.length === 0 && !loadError) {
    return null;
  }

  return (
    <section aria-labelledby="manual-kits-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="manual-kits-heading" className="font-heading text-base text-ibd-dark">
          Kits
        </h3>
        <span className="font-body text-xs text-gray-400">
          {kits.length} {kits.length === 1 ? "line" : "lines"}
        </span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="manual-kit-select" className="sr-only">
          Choose a kit
        </label>
        <select
          id="manual-kit-select"
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
          disabled={available === undefined || available.length === 0}
          className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 font-body text-sm outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20 disabled:bg-gray-50 disabled:text-gray-400"
        >
          <option value="">
            {available === undefined
              ? "Loading kits…"
              : available.length === 0
                ? "No kit on sale"
                : "Choose a kit…"}
          </option>
          {(available ?? []).map((kit) => (
            <option
              key={kit.id}
              value={kit.id}
              disabled={!kit.available || kit.availableQuantity < 1}
            >
              {kit.name} — {formatRs(kit.price)}
              {!kit.available || kit.availableQuantity < 1 ? " (out of stock)" : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={add}
          disabled={!selected}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ibd-navy px-4 font-body text-sm font-bold text-white hover:bg-ibd-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add kit
        </button>
      </div>
      {loadError && (
        <p role="alert" className="font-body text-xs text-red-600">
          Could not load the kits. Reload the page to try again.
        </p>
      )}

      {kits.length > 0 && (
        <ul className="space-y-3">
          {kits.map((line) => {
            const priced = quoteKits[line.key];
            const max = maxKitQuantity(line.kit);
            const parts = chosenParts(line.kit);
            const complete = choicesComplete(line.kit, line.choices);
            const issue = priced?.issues[0];
            return (
              <li key={line.key} className="rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-body text-sm font-bold text-ibd-dark">
                      <Package className="h-4 w-4 shrink-0 text-ibd-navy" aria-hidden="true" />
                      <span className="min-w-0 break-words">{line.kit.name}</span>
                    </p>
                    <p className="mt-0.5 font-body text-xs text-gray-500">
                      {kitContentsText(line.kit)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChange(kits.filter((other) => other.key !== line.key))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove ${line.kit.name}`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {parts.map((part) => {
                  const id = `kit-${line.key}-${part.id}`;
                  return (
                    <div key={part.id} className="mt-3">
                      <label
                        htmlFor={id}
                        className="mb-1 block font-body text-xs font-semibold text-gray-600"
                      >
                        {part.productName}
                      </label>
                      <select
                        id={id}
                        value={line.choices[part.id as string] ?? ""}
                        onChange={(event) => {
                          const next = { ...line.choices };
                          if (event.target.value) next[part.id as string] = event.target.value;
                          else delete next[part.id as string];
                          update(line.key, { choices: next });
                        }}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-body text-sm outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20"
                      >
                        <option value="">Choose an option…</option>
                        {part.options.map((option) => (
                          <option key={option.id} value={option.id} disabled={!option.inStock}>
                            {optionLabel(option)}
                            {option.inStock ? "" : " (out of stock)"}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
                {errors[`kit.${line.key}.choices`] && !complete && (
                  <p className="mt-1 font-body text-xs text-red-600">
                    {errors[`kit.${line.key}.choices`]}
                  </p>
                )}

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <span className="mb-1 block font-body text-xs font-semibold text-gray-600">
                      Quantity
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          update(line.key, { quantity: Math.max(1, line.quantity - 1) })
                        }
                        disabled={line.quantity <= 1}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                        aria-label={`Decrease quantity of ${line.kit.name}`}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span
                        className="min-w-0 flex-1 text-center font-body text-sm font-bold text-ibd-dark"
                        aria-live="polite"
                      >
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          update(line.key, { quantity: Math.min(line.quantity + 1, max) })
                        }
                        disabled={line.quantity >= max}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                        aria-label={`Increase quantity of ${line.kit.name}`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-1 font-body text-[11px] text-gray-500">
                      {line.kit.availableQuantity > 0
                        ? `${line.kit.availableQuantity} ${line.kit.availableQuantity === 1 ? "kit" : "kits"} in stock`
                        : "Out of stock"}
                    </p>
                    {errors[`kit.${line.key}.quantity`] && (
                      <p className="mt-1 font-body text-xs text-red-600">
                        {errors[`kit.${line.key}.quantity`]}
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="mb-1 block font-body text-xs font-semibold text-gray-600">
                      Set price
                    </span>
                    <p className="font-body text-sm font-bold text-ibd-dark">
                      {formatRs(priced?.kitPrice ?? line.kit.price)} each
                      {priced && priced.lineTotal > 0 && line.quantity > 1 && (
                        <span className="ml-2 font-normal text-gray-500">
                          = {formatRs(priced.lineTotal)}
                        </span>
                      )}
                    </p>
                    {priced?.saving ? (
                      <p className="mt-1 font-body text-[11px] font-semibold text-green-700">
                        Saves {formatRs(priced.saving)} against the products one by one
                      </p>
                    ) : null}
                    <p className="mt-1 font-body text-[11px] text-gray-500">
                      A kit has one price: no discount or gift wrap applies.
                    </p>
                  </div>
                </div>

                {issue && (
                  <p role="alert" className="mt-3 font-body text-xs font-semibold text-amber-800">
                    {issue.message}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
