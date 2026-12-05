"use client";

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { SkeletonCard, SkeletonRegion } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getAdminFeatures, updateAdminFeature } from "@/app/actions/adminFeatures";
import type { AdminFeature } from "@/types/api";

/**
 * Admin → Features. Every optional shop feature has a switch stored in the database, so the owner can turn it
 * on or off without a deploy. New features appear here automatically once they are registered in the backend.
 */
export default function AdminFeaturesPage() {
  const [features, setFeatures] = useState<AdminFeature[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void answered(getAdminFeatures(), LOAD_NO_ANSWER).then((res) => {
      if (!alive) return;
      if (res.success && res.data) setFeatures(res.data.features);
      else setError(res.message || "Could not load the features");
    });
    return () => {
      alive = false;
    };
  }, []);

  const replace = (feature: AdminFeature) =>
    setFeatures((prev) => prev?.map((f) => (f.id === feature.id ? feature : f)) ?? prev);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="font-heading text-2xl text-ibd-dark sm:text-3xl">Features</h1>
      <p className="font-body mt-1 text-sm text-gray-600">
        Switch optional shop features on or off. A change reaches customers within a minute.
      </p>

      {error && (
        <p role="alert" className="font-body mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {!features && !error && (
        <SkeletonRegion label="Loading features" className="mt-6">
          <SkeletonCard className="h-32 shadow-none" />
        </SkeletonRegion>
      )}

      <ul className="mt-6 space-y-4">
        {features?.map((feature) => (
          <FeatureCard key={feature.id} feature={feature} onChange={replace} />
        ))}
      </ul>
    </div>
  );
}

function FeatureCard({
  feature,
  onChange,
}: {
  feature: AdminFeature;
  onChange: (f: AdminFeature) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState(feature.setting ? String(feature.setting.value) : "");
  const titleId = `feature-${feature.id}`;

  const save = async (change: { enabled?: boolean; settingValue?: number }, okMessage: string) => {
    setBusy(true);
    try {
      const res = await updateAdminFeature(feature.id, change);
      if (res.success && res.data) {
        onChange(res.data.feature);
        if (res.data.feature.setting) setValue(String(res.data.feature.setting.value));
        toast.success(okMessage);
      } else {
        toast.error(res.message || "Could not save the change");
      }
    } catch {
      toast.error("Could not save the change");
    } finally {
      setBusy(false);
    }
  };

  const setting = feature.setting;
  const parsed = Number(value);
  const valueValid =
    setting !== null &&
    value.trim() !== "" &&
    Number.isFinite(parsed) &&
    parsed >= setting.min &&
    parsed <= setting.max;
  const valueChanged = setting !== null && parsed !== setting.value;

  return (
    <li className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={titleId} className="font-body text-base font-bold text-ibd-dark">
            {feature.label}
            <span
              className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                feature.enabled ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
              }`}
            >
              {feature.enabled ? "On" : "Off"}
            </span>
          </h2>
          <p className="font-body mt-1 text-sm text-gray-600">{feature.description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={feature.enabled}
          aria-labelledby={titleId}
          disabled={busy}
          onClick={() =>
            save(
              { enabled: !feature.enabled },
              `${feature.label} is now ${feature.enabled ? "off" : "on"}`,
            )
          }
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy disabled:opacity-50 ${
            feature.enabled ? "bg-ibd-navy" : "bg-gray-300"
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${
              feature.enabled ? "translate-x-7" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {setting && (
        <form
          className="mt-4 flex flex-wrap items-end gap-3 border-t border-gray-100 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valueValid) void save({ settingValue: parsed }, `${setting.label} saved`);
          }}
        >
          <label className="font-body text-sm font-semibold text-ibd-dark">
            {setting.label}
            <span className="mt-1 flex items-center gap-2">
              <span className="font-normal text-gray-500">{setting.unit}</span>
              <input
                type="number"
                inputMode="numeric"
                min={setting.min}
                max={setting.max}
                step={1}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-32 rounded-lg border border-gray-300 px-3 py-2 text-base font-normal focus:border-ibd-navy focus:outline-2 focus:outline-ibd-navy/30"
              />
            </span>
          </label>
          <button
            type="submit"
            disabled={busy || !valueValid || !valueChanged}
            className="min-h-11 rounded-xl bg-ibd-navy px-5 text-sm font-bold text-white hover:bg-ibd-dark disabled:opacity-40"
          >
            Save
          </button>
          {!valueValid && value !== "" && (
            <p role="alert" className="font-body w-full text-xs text-red-600">
              Enter a number between {setting.min} and {setting.max}.
            </p>
          )}
        </form>
      )}
    </li>
  );
}
