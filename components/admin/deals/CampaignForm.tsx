"use client";

import { answered } from "@/lib/noAnswer";
import { useRef, useState } from "react";
import Image from "next/image";
import { createCampaign, updateCampaign, uploadCampaignHero } from "@/app/actions/adminDeals";
import { isoToPktInput, pktInputToIso, slugify, validateCampaignForm } from "@/lib/deals";
import type { AdminCampaign, CampaignInput } from "@/types/deals";
import { ErrorNote, Field, inputClass } from "./ui";

const orNull = (text: string): string | null => (text.trim() ? text.trim() : null);

/**
 * Create or edit a campaign (frontend spec 054 FE 1, hero upload FE 3). The form stores what the campaign page and
 * the homepage banner show. The hero image is uploaded to Cloudinary through the API, or an https:// address can be
 * pasted instead.
 */
const HERO_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** A little under the API's 10 MB so the upload's own overhead cannot push it over. */
const HERO_MAX_BYTES = 9 * 1024 * 1024;

export function CampaignForm({
  campaign,
  onSaved,
  onCancel,
}: {
  campaign: AdminCampaign | null;
  onSaved: (message: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(campaign?.name ?? "");
  const [slug, setSlug] = useState(campaign?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(campaign));
  const [title, setTitle] = useState(campaign?.title ?? "");
  const [intro, setIntro] = useState(campaign?.intro ?? "");
  const [bannerText, setBannerText] = useState(campaign?.bannerText ?? "");
  const [heroColor, setHeroColor] = useState(campaign?.heroColor ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [heroImage, setHeroImage] = useState(campaign?.heroImage ?? "");
  const [showOnHomepage, setShowOnHomepage] = useState(campaign?.showOnHomepage ?? false);
  const [seoTitle, setSeoTitle] = useState(campaign?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(campaign?.seoDescription ?? "");
  const [startsAt, setStartsAt] = useState(isoToPktInput(campaign?.startsAt));
  const [endsAt, setEndsAt] = useState(isoToPktInput(campaign?.endsAt));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const startsIso = pktInputToIso(startsAt);
  const endsIso = pktInputToIso(endsAt);

  const chooseHero = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!HERO_TYPES.includes(file.type)) {
      setUploadError("Choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > HERO_MAX_BYTES) {
      setUploadError("That image is over 9 MB. Choose a smaller one.");
      return;
    }
    setUploading(true);
    const body = new FormData();
    body.append("image", file);
    const result = await answered(uploadCampaignHero(body));
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
    if (result.success && result.data) setHeroImage(result.data.url);
    else setUploadError(result.message || "The image could not be uploaded.");
  };

  const save = async () => {
    setError("");
    const problem = validateCampaignForm({ name, slug, startsAt: startsIso, endsAt: endsIso });
    if (problem) {
      setError(problem);
      return;
    }
    if (heroImage.trim() && !/^https:\/\//i.test(heroImage.trim())) {
      setError("The hero image must be a web address starting with https://.");
      return;
    }
    const body: CampaignInput = {
      name: name.trim(),
      slug,
      title: orNull(title),
      intro: orNull(intro),
      bannerText: orNull(bannerText),
      heroColor: orNull(heroColor),
      heroImage: orNull(heroImage),
      showOnHomepage,
      seoTitle: orNull(seoTitle),
      seoDescription: orNull(seoDescription),
      startsAt: startsIso as string,
      endsAt: endsIso,
    };
    setSaving(true);
    try {
      const answer = campaign
        ? await updateCampaign(campaign.id, body)
        : await createCampaign(body);
      if (answer.success) onSaved(campaign ? "Campaign updated." : "Campaign created.");
      else setError(answer.message || "Could not save this campaign.");
    } catch {
      setError("Could not save this campaign. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="space-y-5 p-4 sm:p-6"
    >
      <Field label="Name *" htmlFor="campaign-name">
        <input
          id="campaign-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          maxLength={120}
          placeholder="e.g. Back to School"
          className={inputClass}
        />
      </Field>

      <Field
        label="Page address *"
        htmlFor="campaign-slug"
        hint={
          campaign
            ? "Changing this breaks any link already shared."
            : "Shoppers will open the campaign at this address."
        }
      >
        <div className="flex items-center gap-2">
          <span className="font-body text-sm text-gray-500">/</span>
          <input
            id="campaign-slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value.toLowerCase());
              setSlugTouched(true);
            }}
            maxLength={80}
            placeholder="back-to-school"
            className={inputClass}
          />
        </div>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts (Pakistan time) *" htmlFor="campaign-starts">
          <input
            id="campaign-starts"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Ends (Pakistan time) *" htmlFor="campaign-ends">
          <input
            id="campaign-ends"
            type="datetime-local"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Page title" htmlFor="campaign-title">
        <input
          id="campaign-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          className={inputClass}
        />
      </Field>

      <Field label="Introduction" htmlFor="campaign-intro">
        <textarea
          id="campaign-intro"
          value={intro}
          onChange={(e) => setIntro(e.target.value)}
          maxLength={1000}
          rows={3}
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Banner text" htmlFor="campaign-banner" hint="Shown on the homepage banner.">
          <input
            id="campaign-banner"
            value={bannerText}
            onChange={(e) => setBannerText(e.target.value)}
            maxLength={200}
            placeholder="e.g. Up to 30% off"
            className={inputClass}
          />
        </Field>
        <Field label="Hero colour" htmlFor="campaign-color">
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Pick hero colour"
              value={/^#[0-9a-f]{6}$/i.test(heroColor) ? heroColor : "#0f766e"}
              onChange={(e) => setHeroColor(e.target.value)}
              className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-white p-1"
            />
            <input
              id="campaign-color"
              value={heroColor}
              onChange={(e) => setHeroColor(e.target.value)}
              maxLength={20}
              placeholder="#0f766e"
              className={inputClass}
            />
          </div>
        </Field>
      </div>

      <Field
        label="Hero image"
        hint="Optional. Wide pictures work best (about 2400 × 900). JPEG, PNG or WebP, up to 9 MB. Without one the hero uses the colour above."
      >
        <div className="space-y-3">
          {heroImage.trim() && /^https:\/\//i.test(heroImage.trim()) && (
            <div className="relative h-32 w-full max-w-md overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
              <Image
                src={heroImage.trim()}
                alt="Hero image preview"
                fill
                sizes="448px"
                className="object-cover"
                unoptimized
              />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInput}
              id="campaign-image-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => void chooseHero(e.target.files?.[0])}
              className="sr-only"
            />
            <label
              htmlFor="campaign-image-file"
              className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-gray-300 px-4 font-body text-sm font-semibold text-gray-800 hover:bg-gray-50 ${uploading ? "pointer-events-none opacity-60" : ""}`}
            >
              {uploading ? "Uploading…" : heroImage.trim() ? "Replace image" : "Upload image"}
            </label>
            {heroImage.trim() && (
              <button
                type="button"
                onClick={() => setHeroImage("")}
                className="min-h-11 rounded-xl px-3 font-body text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                Remove
              </button>
            )}
          </div>
          {uploadError && (
            <p role="alert" className="font-body text-sm text-red-700">
              {uploadError}
            </p>
          )}
          <details>
            <summary className="cursor-pointer font-body text-xs font-semibold text-gray-600">
              Or paste an image address
            </summary>
            <input
              id="campaign-image"
              type="url"
              aria-label="Hero image address"
              value={heroImage}
              onChange={(e) => setHeroImage(e.target.value)}
              placeholder="https://"
              className={`${inputClass} mt-2`}
            />
          </details>
        </div>
      </Field>

      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={showOnHomepage}
          onChange={(e) => setShowOnHomepage(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300"
        />
        <span className="font-body text-sm text-gray-800">Show a banner on the homepage</span>
      </label>

      <fieldset className="space-y-4 rounded-xl border border-gray-200 p-4">
        <legend className="px-1 font-body text-xs font-bold uppercase tracking-wider text-gray-500">
          Search engines
        </legend>
        <Field label="SEO title" htmlFor="campaign-seo-title">
          <input
            id="campaign-seo-title"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            maxLength={200}
            className={inputClass}
          />
        </Field>
        <Field label="SEO description" htmlFor="campaign-seo-description">
          <textarea
            id="campaign-seo-description"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            maxLength={300}
            rows={2}
            className={inputClass}
          />
        </Field>
      </fieldset>

      <ErrorNote message={error} />

      <div className="sticky bottom-0 -mx-4 grid grid-cols-2 gap-2 border-t border-gray-100 bg-white px-4 py-3 sm:-mx-6 sm:flex sm:justify-end sm:px-6">
        <button
          type="button"
          onClick={onCancel}
          className="col-span-2 min-h-11 rounded-xl border border-gray-200 px-5 font-body text-sm font-bold text-gray-700 hover:bg-gray-50 sm:col-span-1"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="btn-primary order-first col-span-2 min-h-11 disabled:opacity-50 sm:order-last sm:col-span-1"
        >
          {saving ? "Saving…" : campaign ? "Save changes" : "Create campaign"}
        </button>
      </div>
    </form>
  );
}
