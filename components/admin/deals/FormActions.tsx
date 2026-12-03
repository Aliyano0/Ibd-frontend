"use client";

/** The sticky Cancel / Preview / Save row at the foot of a deal form (shared by the FE 4 forms). */
export function FormActions({
  onCancel,
  onPreview,
  needsPreview,
  previewIsCurrent,
  hasPreview,
  previewing,
  saving,
  saveLabel,
  previewHint,
}: {
  onCancel: () => void;
  onPreview: () => void;
  needsPreview: boolean;
  previewIsCurrent: boolean;
  hasPreview: boolean;
  previewing: boolean;
  saving: boolean;
  saveLabel: string;
  previewHint: string;
}) {
  return (
    <>
      <div className="sticky bottom-0 -mx-4 grid grid-cols-2 gap-2 border-t border-gray-100 bg-white px-4 py-3 sm:-mx-6 sm:flex sm:justify-end sm:px-6">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-xl border border-gray-200 px-5 font-body text-sm font-bold text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        {needsPreview && (
          <button
            type="button"
            onClick={onPreview}
            disabled={previewing || saving}
            className="min-h-11 rounded-xl border border-ibd-navy px-5 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream disabled:opacity-50"
          >
            {previewing ? "Checking…" : hasPreview ? "Preview again" : "Preview"}
          </button>
        )}
        <button
          type="submit"
          disabled={saving || previewing || (needsPreview && !previewIsCurrent)}
          className="btn-primary order-first col-span-2 min-h-11 disabled:opacity-50 sm:order-last sm:col-span-1"
        >
          {saving ? "Saving…" : saveLabel}
        </button>
      </div>
      {needsPreview && !previewIsCurrent && (
        <p className="-mt-2 text-right font-body text-xs text-gray-500">{previewHint}</p>
      )}
    </>
  );
}
