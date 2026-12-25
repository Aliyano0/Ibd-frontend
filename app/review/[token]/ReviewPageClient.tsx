"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { lookupReviewInvite, submitInviteReview } from "@/app/actions/reviews";
import type { ReviewInviteProduct } from "@/types/api";

const INPUT_CLASS =
  "w-full px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all";

const expiryLabel = (value: string): string =>
  new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** Keyboard- and screen-reader-friendly 1–5 star picker (spec 053 §3). */
function StarRating({
  name,
  value,
  onChange,
  error,
}: {
  name: string;
  /** 0 while nothing is chosen: the customer decides, not the page (spec 074 §6) */
  value: number;
  onChange: (rating: number) => void;
  error?: string | undefined;
}) {
  return (
    <fieldset className="min-w-0" aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="font-body text-xs font-bold text-gray-500">Your rating *</legend>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <label key={star} className="min-h-11 min-w-11 cursor-pointer">
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              className="peer sr-only"
            />
            <span
              aria-label={`${star} out of 5 stars`}
              className={`flex h-11 w-11 items-center justify-center rounded-lg border text-lg peer-focus-visible:ring-2 peer-focus-visible:ring-ibd-navy ${
                star <= value
                  ? "border-amber-300 bg-amber-50 text-amber-500"
                  : "border-gray-200 text-gray-300"
              }`}
            >
              ★
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${name}-error`} role="alert" className="mt-1 font-body text-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export default function ReviewPageClient({ token }: { token: string }) {
  const [products, setProducts] = useState<ReviewInviteProduct[]>([]);
  const [firstName, setFirstName] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [suggestedDisplayName, setSuggestedDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const [busyProduct, setBusyProduct] = useState<string | null>(null);
  const [quick, setQuick] = useState(false);
  /** Shown in the form it belongs to: with several products, a message at the end of the page is out of sight */
  const [error, setError] = useState<{ productId: string; text: string; stars?: boolean } | null>(
    null,
  );
  const [forms, setForms] = useState<
    Record<string, { rating: number; title: string; comment: string; displayName: string }>
  >({});

  useEffect(() => {
    let active = true;
    // Loading starts true for this one-time fetch; only async results update it.
    lookupReviewInvite(token)
      .then((response) => {
        if (!active) return;
        if (!response.success || !response.data) {
          setInvalid(true);
          return;
        }
        const data = response.data;
        setProducts(data.products);
        setFirstName(data.firstName);
        setQuick(data.kind === "QUICK");
        setExpiresAt(data.expiresAt);
        setSuggestedDisplayName(data.suggestedDisplayName);
        setForms(
          Object.fromEntries(
            data.products.map((p) => [
              p.id,
              { rating: 0, title: "", comment: "", displayName: data.suggestedDisplayName },
            ]),
          ),
        );
        setSubmitted(Object.fromEntries(data.products.map((p) => [p.id, p.reviewed])));
      })
      .catch(() => active && setInvalid(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [token]);

  const updateForm = (productId: string, patch: Partial<(typeof forms)[string]>) =>
    setForms((prev) => ({ ...prev, [productId]: { ...prev[productId]!, ...patch } }));

  const submit = async (productId: string) => {
    const form = forms[productId];
    if (!form) return;
    setError(null);
    const fail = (text: string) => setError({ productId, text });
    if (form.rating === 0) {
      setError({ productId, text: "Please choose a star rating.", stars: true });
      document.querySelector<HTMLInputElement>(`input[name="rating-${productId}"]`)?.focus();
      return;
    }
    const comment = form.comment.trim();
    if (comment && comment.length < 10) {
      fail("Please write at least 10 characters in the comment, or leave it empty.");
      return;
    }
    const displayName = form.displayName.trim();
    if (displayName.length < 2 || displayName.length > 40) {
      fail("Please use a name between 2 and 40 characters.");
      return;
    }
    setBusyProduct(productId);
    try {
      const response = await submitInviteReview({
        token,
        productId,
        rating: form.rating,
        ...(form.title.trim() ? { title: form.title.trim() } : {}),
        ...(comment ? { comment } : {}),
        displayName,
      });
      if (response.success) {
        setSubmitted((prev) => ({ ...prev, [productId]: true }));
      } else {
        fail(response.message || "Could not submit your review.");
      }
    } catch {
      fail("Could not submit your review.");
    } finally {
      setBusyProduct(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10" aria-busy="true" aria-live="polite">
        <p className="font-body text-sm text-gray-500">Loading…</p>
      </div>
    );
  }

  if (invalid) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-10">
        <h1 className="font-heading text-2xl font-bold text-ibd-dark">
          This review link is no longer valid
        </h1>
        <p className="font-body text-sm text-gray-600">
          It may have expired or already been used for every item. Nothing is wrong with your
          purchase.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-xl bg-ibd-navy px-5 py-2.5 font-body text-sm font-bold text-white hover:bg-ibd-dark"
        >
          Back to the shop
        </Link>
      </div>
    );
  }

  const pending = products.filter((p) => !submitted[p.id]);

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-bold text-ibd-dark sm:text-3xl">
          How was your {quick ? "purchase" : "order"}
          {firstName ? `, ${firstName}` : ""}?
        </h1>
        <p className="font-body text-sm text-gray-600">
          Tell us what you thought. One review per item. This private link stops working on{" "}
          <strong>{expiryLabel(expiresAt)}</strong>.
        </p>
      </header>

      {products.map((product) => (
        <section
          key={product.id}
          className="min-w-0 space-y-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex min-w-0 items-center gap-3">
            {product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image}
                alt=""
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
                loading="lazy"
              />
            ) : null}
            <div className="min-w-0">
              <h2 className="break-words font-body font-bold text-ibd-dark">{product.name}</h2>
              {product.option && (
                <p className="font-body text-xs text-gray-500">{product.option}</p>
              )}
            </div>
          </div>

          {submitted[product.id] ? (
            <p
              className="rounded-xl bg-green-50 p-3 font-body text-sm font-bold text-green-700"
              role="status"
            >
              Review submitted for this item.
            </p>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void submit(product.id);
              }}
            >
              <StarRating
                name={`rating-${product.id}`}
                value={forms[product.id]?.rating ?? 0}
                onChange={(rating) => {
                  updateForm(product.id, { rating });
                  if (error?.stars) setError(null);
                }}
                error={error?.stars && error.productId === product.id ? error.text : undefined}
              />
              <div className="min-w-0">
                <label
                  htmlFor={`title-${product.id}`}
                  className="font-body text-xs font-bold text-gray-500"
                >
                  Title (optional)
                </label>
                <input
                  id={`title-${product.id}`}
                  maxLength={100}
                  value={forms[product.id]?.title ?? ""}
                  onChange={(e) => updateForm(product.id, { title: e.target.value })}
                  className={`mt-1 ${INPUT_CLASS}`}
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor={`comment-${product.id}`}
                  className="font-body text-xs font-bold text-gray-500"
                >
                  Comment (optional)
                </label>
                <textarea
                  id={`comment-${product.id}`}
                  rows={3}
                  maxLength={1000}
                  value={forms[product.id]?.comment ?? ""}
                  onChange={(e) => updateForm(product.id, { comment: e.target.value })}
                  className={`mt-1 ${INPUT_CLASS}`}
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor={`name-${product.id}`}
                  className="font-body text-xs font-bold text-gray-500"
                >
                  Display name (2–40 characters)
                </label>
                <input
                  id={`name-${product.id}`}
                  maxLength={40}
                  value={forms[product.id]?.displayName ?? suggestedDisplayName}
                  onChange={(e) => updateForm(product.id, { displayName: e.target.value })}
                  className={`mt-1 ${INPUT_CLASS}`}
                />
              </div>
              {error && !error.stars && error.productId === product.id && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 font-body text-sm text-red-700"
                >
                  {error.text}
                </p>
              )}
              <button
                type="submit"
                disabled={busyProduct === product.id}
                className="min-h-11 w-full rounded-xl bg-ibd-navy px-5 py-2.5 font-body text-sm font-bold text-white hover:bg-ibd-dark disabled:opacity-50 sm:w-auto"
              >
                {busyProduct === product.id ? "Sending…" : "Submit review"}
              </button>
            </form>
          )}
        </section>
      ))}

      {pending.length === 0 && products.length > 0 && (
        <p className="text-center font-body text-sm text-gray-500">
          You have reviewed everything. Thank you!
        </p>
      )}
    </div>
  );
}
