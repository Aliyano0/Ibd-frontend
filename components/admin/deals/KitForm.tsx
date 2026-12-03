"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { createKit, previewKit, updateKit, uploadKitImage } from "@/app/actions/adminDeals";
import { getProductVariants } from "@/app/actions/variants";
import {
  MAX_KIT_IMAGES,
  draftsToItems,
  partsToDrafts,
  validateKitForm,
  type PartDraft,
} from "@/lib/kits";
import { isoToPktInput, pktInputToIso, slugify } from "@/lib/deals";
import type { AdminCampaign, AdminKit, KitInput, KitPreview } from "@/types/deals";
import { CampaignWindowFields } from "./CampaignWindowFields";
import { FormActions } from "./FormActions";
import { KitPartsEditor, hasActiveOptions, type ProductOptions } from "./KitPartsEditor";
import { KitPreviewPanel } from "./KitPreviewPanel";
import { ErrorNote, Field, inputClass } from "./ui";
import { useDealPreview } from "./useDealPreview";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** A little under the API's 10 MB so the upload's own overhead cannot push it over. */
const IMAGE_MAX_BYTES = 9 * 1024 * 1024;

let rowCounter = 0;

/**
 * Create or edit a kit (frontend spec 054 FE 5): a fixed set of products sold at one price. Saved only after the
 * API preview of the current parts, price and dates has been looked at, so the admin sees the real saving,
 * the stock and every warning first.
 */
export function KitForm({
  kit,
  campaigns,
  onSaved,
  onCancel,
}: {
  kit: AdminKit | null;
  /** Campaigns a kit may join: not archived */
  campaigns: AdminCampaign[];
  onSaved: (message: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(kit?.name ?? "");
  const [slug, setSlug] = useState(kit?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(kit));
  const [description, setDescription] = useState(kit?.description ?? "");
  const [price, setPrice] = useState(kit ? String(kit.price) : "");
  const [images, setImages] = useState<string[]>(kit?.images ?? []);
  const [pasted, setPasted] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<PartDraft[]>(() => (kit ? partsToDrafts(kit.parts) : []));
  const [options, setOptions] = useState<Record<string, ProductOptions>>({});
  const [campaignId, setCampaignId] = useState(kit?.campaignId ?? "");
  const [startsAt, setStartsAt] = useState(isoToPktInput(kit?.startsAt));
  const [endsAt, setEndsAt] = useState(isoToPktInput(kit?.endsAt));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Each product's options are asked for once, the first time a row for it appears. When they arrive, a product
  // with no options can only be a plain part, and one with options may not stay plain.
  const asked = useRef(new Set<string>());
  useEffect(() => {
    const settle = (productId: string, found: ProductOptions) => {
      setOptions((prev) => ({ ...prev, [productId]: found }));
      const withOptions = hasActiveOptions(found);
      if (withOptions === null) return;
      setRows((prev) =>
        prev.map((r) => {
          if (r.productId !== productId) return r;
          if (!withOptions && r.mode !== "plain") return { ...r, mode: "plain", variantId: "" };
          if (withOptions && r.mode === "plain") return { ...r, mode: "chosen" };
          return r;
        }),
      );
    };
    for (const row of rows) {
      if (asked.current.has(row.productId)) continue;
      asked.current.add(row.productId);
      getProductVariants(row.productId, { admin: true })
        .then((answer) =>
          settle(row.productId, answer.success && answer.data ? answer.data.variants : "error"),
        )
        .catch(() => settle(row.productId, "error"));
    }
  }, [rows]);

  const campaign = campaigns.find((c) => c.id === campaignId) ?? null;
  const startsIso = pktInputToIso(startsAt);
  const endsIso = pktInputToIso(endsAt);
  const priceNumber = price.trim() === "" ? NaN : Number(price);

  const payload: KitInput = useMemo(
    () => ({
      name: name.trim(),
      slug,
      description: description.trim() ? description.trim() : null,
      images,
      price: priceNumber,
      items: draftsToItems(rows),
      campaignId: campaignId || null,
      startsAt: startsIso,
      endsAt: endsIso,
    }),
    [name, slug, description, images, priceNumber, rows, campaignId, startsIso, endsIso],
  );

  // What decides the figures: price, parts and when it runs. Name, picture and text do not need a new preview.
  const pricingKey = JSON.stringify([
    payload.price,
    payload.items,
    payload.campaignId,
    payload.startsAt,
    payload.endsAt,
  ]);
  const originalKey = kit
    ? JSON.stringify([
        kit.price,
        draftsToItems(partsToDrafts(kit.parts)),
        kit.campaignId,
        kit.startsAt,
        kit.endsAt,
      ])
    : null;

  const gate = useDealPreview<{ preview: KitPreview }>({
    pricingKey,
    originalKey,
    load: () => previewKit(payload),
    fallbackMessage: "Could not preview this kit.",
  });

  const problem = validateKitForm(
    {
      name,
      slug,
      price: priceNumber,
      rows,
      startsAt: startsIso,
      endsAt: endsIso,
      productHasOptions: (id) => hasActiveOptions(options[id]),
    },
    campaign,
  );

  const addProduct = (product: { id: string; name: string }) =>
    setRows((prev) =>
      prev.some((r) => r.productId === product.id)
        ? prev
        : [
            ...prev,
            {
              key: `new-${++rowCounter}`,
              productId: product.id,
              productName: product.name,
              mode: "plain",
              variantId: "",
              quantity: "1",
            },
          ],
    );

  const chooseImage = async (file: File | undefined) => {
    if (!file) return;
    setUploadError("");
    if (images.length >= MAX_KIT_IMAGES) {
      setUploadError(`A kit has at most ${MAX_KIT_IMAGES} pictures.`);
      return;
    }
    if (!IMAGE_TYPES.includes(file.type)) {
      setUploadError("Choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > IMAGE_MAX_BYTES) {
      setUploadError("That image is over 9 MB. Choose a smaller one.");
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("image", file);
      const result = await uploadKitImage(body);
      if (result.success && result.data) {
        const url = result.data.url;
        setImages((prev) => (prev.length < MAX_KIT_IMAGES ? [...prev, url] : prev));
      } else setUploadError(result.message || "The image could not be uploaded.");
    } catch {
      setUploadError("The image could not be uploaded. Try again.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const addPasted = () => {
    const url = pasted.trim();
    if (!/^https:\/\//i.test(url)) {
      setUploadError("The image address must start with https://.");
      return;
    }
    if (images.length >= MAX_KIT_IMAGES) {
      setUploadError(`A kit has at most ${MAX_KIT_IMAGES} pictures.`);
      return;
    }
    setUploadError("");
    setImages((prev) => [...prev, url]);
    setPasted("");
  };

  const moveFirst = (index: number) =>
    setImages((prev) => [prev[index] as string, ...prev.filter((_, i) => i !== index)]);

  const runPreview = async () => {
    setError("");
    if (problem) return setError(problem);
    setError(await gate.run());
  };

  const save = async () => {
    setError("");
    if (problem) return setError(problem);
    setSaving(true);
    try {
      const answer = kit ? await updateKit(kit.id, payload) : await createKit(payload);
      if (answer.success) onSaved(kit ? "Kit updated." : "Kit created.");
      else setError(answer.message || "Could not save this kit.");
    } catch {
      setError("Could not save this kit. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (gate.needsPreview && !gate.isCurrent) void runPreview();
        else void save();
      }}
      className="space-y-5 p-4 sm:p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name *" htmlFor="kit-name">
          <input
            id="kit-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            maxLength={120}
            placeholder="e.g. Class 5 Study Starter Kit"
            className={inputClass}
          />
        </Field>
        <Field label="Page address *" htmlFor="kit-slug" hint={`Shown as /kits/${slug || "…"}`}>
          <input
            id="kit-slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value.toLowerCase());
              setSlugTouched(true);
            }}
            maxLength={80}
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="Description"
        htmlFor="kit-description"
        hint="Optional. Shown on the kit page (up to 2000 characters)."
      >
        <textarea
          id="kit-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={3}
          className={inputClass}
        />
      </Field>

      <Field
        label="Kit price (Rs.) *"
        htmlFor="kit-price"
        hint="One price for the whole kit, the same whichever option a shopper chooses. No sale, quantity deal, spend and save or promo code applies to a kit."
      >
        <input
          id="kit-price"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={inputClass}
        />
      </Field>

      <div>
        <p className="mb-3 font-body text-sm font-bold text-ibd-dark">Products in the kit *</p>
        <KitPartsEditor rows={rows} options={options} onChange={setRows} onAdd={addProduct} />
      </div>

      <Field
        label="Pictures"
        hint={`Optional, up to ${MAX_KIT_IMAGES}; the first is the main one. JPEG, PNG or WebP, up to 9 MB. With none, the kit shows the first picture of each product.`}
      >
        <div className="space-y-3">
          {images.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((url, i) => (
                <li key={url} className="space-y-1">
                  <div className="relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                    <Image
                      src={url}
                      alt={`Kit picture ${i + 1}`}
                      fill
                      sizes="160px"
                      className="object-cover"
                      unoptimized
                    />
                    {i === 0 && (
                      <span className="absolute left-1 top-1 rounded bg-ibd-navy px-1.5 py-0.5 font-body text-[10px] font-bold text-white">
                        Main
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => moveFirst(i)}
                        className="min-h-11 rounded-lg px-2 font-body text-xs font-bold text-ibd-navy hover:bg-ibd-cream"
                      >
                        Make main
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, n) => n !== i))}
                      aria-label={`Remove kit picture ${i + 1}`}
                      className="min-h-11 rounded-lg px-2 font-body text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <input
            ref={fileInput}
            id="kit-image-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading || images.length >= MAX_KIT_IMAGES}
            onChange={(e) => void chooseImage(e.target.files?.[0])}
            className="sr-only"
          />
          <label
            htmlFor="kit-image-file"
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-gray-300 px-4 font-body text-sm font-semibold text-gray-800 hover:bg-gray-50 ${uploading || images.length >= MAX_KIT_IMAGES ? "pointer-events-none opacity-60" : ""}`}
          >
            {uploading ? "Uploading…" : "Upload picture"}
          </label>
          {uploadError && (
            <p role="alert" className="font-body text-sm text-red-700">
              {uploadError}
            </p>
          )}
          <details>
            <summary className="cursor-pointer font-body text-xs font-semibold text-gray-600">
              Or paste a picture address
            </summary>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                aria-label="Kit picture address"
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                placeholder="https://"
                className={inputClass}
              />
              <button
                type="button"
                onClick={addPasted}
                className="min-h-11 shrink-0 rounded-xl border border-ibd-navy px-4 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream"
              >
                Add
              </button>
            </div>
          </details>
        </div>
      </Field>

      <CampaignWindowFields
        idPrefix="kit"
        what="kit"
        campaigns={campaigns}
        campaignId={campaignId}
        onCampaignChange={setCampaignId}
        startsAt={startsAt}
        endsAt={endsAt}
        onStartsAt={setStartsAt}
        onEndsAt={setEndsAt}
        savedCampaignId={kit?.campaignId}
        startRequired={false}
      />

      {gate.preview && (
        <div>
          <KitPreviewPanel preview={gate.preview.data.preview} />
          {!gate.isCurrent && (
            <p role="status" className="mt-2 font-body text-xs text-amber-700">
              You changed the kit after this preview. Preview again before saving.
            </p>
          )}
        </div>
      )}

      <ErrorNote message={error} />

      <FormActions
        onCancel={onCancel}
        onPreview={() => void runPreview()}
        needsPreview={gate.needsPreview}
        previewIsCurrent={gate.isCurrent}
        hasPreview={gate.preview !== null}
        previewing={gate.previewing}
        saving={saving}
        saveLabel={kit ? "Save changes" : "Create kit"}
        previewHint="Preview the kit first to see the saving, the stock and any warnings."
      />
    </form>
  );
}
