"use client";

import { useEffect, useState } from "react";
import { countWords, MIN_DESCRIPTION_WORDS } from "@/lib/categoryListing";
import type { Category } from "@/types/api";

const LABEL =
  "block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5" as const;
const FIELD =
  "w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20" as const;

/** Name and description of one category (spec 069 P6). `onSave` answers whether it was saved; if not, the form stays. */
export function CategoryEditDialog({
  category,
  onSave,
  onClose,
}: {
  category: Category;
  onSave: (changes: { name: string; description: string }) => Promise<boolean>;
  onClose: () => void;
}) {
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description ?? "");
  const [saving, setSaving] = useState(false);
  const words = countWords(description);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const saved = await onSave({ name: name.trim(), description: description.trim() });
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-category-title"
    >
      <form
        onSubmit={submit}
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-full overflow-y-auto p-5 sm:p-6 space-y-4"
      >
        <h2 id="edit-category-title" className="font-heading text-lg text-ibd-dark">
          Edit category
        </h2>
        <div>
          <label htmlFor="edit-category-name" className={LABEL}>
            Name *
          </label>
          <input
            id="edit-category-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            autoFocus
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="edit-category-description" className={LABEL}>
            Description
          </label>
          <textarea
            id="edit-category-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={7}
            aria-describedby="edit-category-hint"
            className={`${FIELD} resize-y`}
          />
          <p id="edit-category-hint" className="font-body text-xs text-gray-500 mt-1">
            {words} {words === 1 ? "word" : "words"}. Shown on the category&apos;s page and to
            Google. A category with only 1 or 2 products needs at least {MIN_DESCRIPTION_WORDS}{" "}
            words to appear on Google.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-11 px-4 rounded-xl font-body font-bold text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || name.trim().length < 2}
            className="min-h-11 bg-ibd-navy text-white px-5 rounded-xl font-body font-bold text-sm hover:bg-ibd-dark disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
