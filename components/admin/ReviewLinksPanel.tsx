"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { toast } from "sonner";
import { cancelReviewLink, createQuickReviewLink, getReviewLinks } from "@/app/actions/reviewLinks";
import NewReviewLinkCard from "@/components/admin/NewReviewLinkCard";
import ProductSearchBox from "@/components/admin/ProductSearchBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { REVIEW_LINK_BADGE, reviewedCount, reviewLinkDate } from "@/lib/reviewLinks";
import { whatsAppDigits } from "@/lib/whatsapp";
import type { NewReviewLink, Product, ReviewLinkListItem } from "@/types/api";

const MAX_PRODUCTS = 20;
const INPUT =
  "mt-1 w-full rounded-xl border border-gray-200 px-4 py-2.5 font-body text-sm outline-none transition focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20";
const LABEL = "font-body text-xs font-bold text-gray-600";

/** Quick links and the list of links made by staff: the "Links" tab of /admin/reviews (spec 074 §5), admins only. */
export default function ReviewLinksPanel() {
  const [links, setLinks] = useState<ReviewLinkListItem[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState<ReviewLinkListItem | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    const response = await answered(getReviewLinks(page), LOAD_NO_ANSWER);
    if (response.success && response.data) {
      setLinks(response.data.links);
      setTotalPages(response.data.pagination.totalPages);
    } else {
      setError(response.message || "Could not load the links");
    }
  }, [page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the list when the tab or page changes
    void load();
  }, [load]);

  const cancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    const response = await answered(cancelReviewLink(cancelling.id));
    setBusy(false);
    setCancelling(null);
    if (response.success) toast.success("Link cancelled");
    else toast.error(response.message || "Could not cancel the link");
    void load();
  };

  return (
    <div className="space-y-6">
      <QuickLinkForm onMade={() => (page === 1 ? void load() : setPage(1))} />

      <section aria-labelledby="review-links-heading" className="space-y-4">
        <h2 id="review-links-heading" className="font-heading text-lg text-ibd-dark">
          Links made by staff
        </h2>
        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="font-body text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-2 min-h-11 font-body text-sm font-bold text-red-700 underline"
            >
              Try again
            </button>
          </div>
        ) : links === null ? (
          <AdminCardListSkeleton />
        ) : links.length === 0 ? (
          <p className="rounded-2xl border border-gray-100 bg-white p-8 text-center font-body text-sm text-gray-500">
            No links yet. Make one above, or open a delivered order.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {links.map((link) => (
              <li
                key={link.id}
                className="flex min-w-0 flex-col rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="break-words font-body text-sm font-bold text-ibd-dark">
                    {link.customerName ?? "Customer"}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-body text-xs font-bold ${REVIEW_LINK_BADGE[link.state].cls}`}
                  >
                    {REVIEW_LINK_BADGE[link.state].label}
                  </span>
                  <span className="font-body text-xs text-gray-500">{reviewedCount(link)}</span>
                </div>
                <p className="mt-2 break-words font-body text-sm text-gray-600">
                  {link.products.join(", ")}
                </p>
                <p className="mb-3 mt-2 font-body text-xs text-gray-500">
                  {link.order ? "Order link" : "Quick link"} by {link.createdBy ?? "staff"}
                  {link.createdAt && ` on ${reviewLinkDate(link.createdAt)}`}
                  {link.state === "ACTIVE" &&
                    link.expiresAt &&
                    `, works until ${reviewLinkDate(link.expiresAt)}`}
                </p>
                <div className="mt-auto flex flex-wrap gap-2">
                  {link.order && (
                    <Link
                      href={`/admin/orders?order=${encodeURIComponent(link.order.id)}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-300 bg-white px-4 font-body text-sm font-bold text-ibd-dark hover:bg-gray-50"
                    >
                      Order {link.order.displayNumber}
                    </Link>
                  )}
                  {link.state === "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => setCancelling(link)}
                      className="min-h-11 flex-1 rounded-xl border border-red-200 bg-white px-4 font-body text-sm font-bold text-red-700 hover:bg-red-50"
                    >
                      Cancel link
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="min-h-11 rounded-xl border border-gray-200 bg-white px-4 font-body text-sm font-bold disabled:opacity-50"
            >
              Previous
            </button>
            <span className="font-body text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-11 rounded-xl border border-gray-200 bg-white px-4 font-body text-sm font-bold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={!!cancelling}
        title="Cancel this link?"
        message="It stops working at once. Reviews already sent are kept."
        confirmLabel="Cancel link"
        cancelLabel="Keep it"
        tone="red"
        busy={busy}
        onConfirm={() => void cancel()}
        onCancel={() => setCancelling(null)}
      />
    </div>
  );
}

function QuickLinkForm({ onMade }: { onMade: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [products, setProducts] = useState<Pick<Product, "id" | "name">[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ link: NewReviewLink; phone: string } | null>(null);

  const problem = (): string => {
    const length = name.trim().length;
    if (length < 2 || length > 40) return "Enter the customer's name, 2 to 40 characters.";
    // 92 and ten digits: anything shorter opens an empty WhatsApp chat
    if (phone.trim() && whatsAppDigits(phone).length < 12) {
      return "This phone number is not complete. Correct it, or leave it empty.";
    }
    return products.length === 0 ? "Choose at least one product." : "";
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = problem();
    setError(found);
    if (found) return;
    setBusy(true);
    const response = await answered(
      createQuickReviewLink({
        customerName: name.trim(),
        productIds: products.map((product) => product.id),
      }),
    );
    setBusy(false);
    if (response.success && response.data) {
      setMade({ link: response.data, phone: phone.trim() });
      setName("");
      setPhone("");
      setProducts([]);
      onMade();
    } else {
      setError(response.message || "Could not make the link.");
    }
  };

  const chosen = (product: Product) => products.some((item) => item.id === product.id);

  return (
    <section
      aria-labelledby="quick-link-heading"
      className="space-y-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
    >
      <div>
        <h2 id="quick-link-heading" className="font-heading text-lg text-ibd-dark">
          Quick link
        </h2>
        <p className="mt-1 font-body text-sm text-gray-600">
          For a sale that was never entered as an order. Only for sales that really took place:
          these reviews are marked as verified purchases.
        </p>
      </div>

      {made && <NewReviewLinkCard link={made.link} phone={made.phone} about="purchase" />}

      <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="quick-link-name" className={LABEL}>
              Customer&apos;s name
            </label>
            <input
              id="quick-link-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              autoComplete="off"
              className={INPUT}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="quick-link-phone" className={LABEL}>
              WhatsApp number (optional)
            </label>
            <input
              id="quick-link-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0300 1234567"
              autoComplete="off"
              aria-describedby="quick-link-phone-note"
              className={INPUT}
            />
            <p id="quick-link-phone-note" className="mt-1 font-body text-xs text-gray-500">
              Only opens WhatsApp on this device. It is not saved.
            </p>
          </div>
        </div>

        <div>
          <p className={`${LABEL} mb-1`}>
            Products ({products.length} of {MAX_PRODUCTS})
          </p>
          <ProductSearchBox
            id="quick-link-product-search"
            onPick={(product) =>
              setProducts((prev) =>
                prev.length >= MAX_PRODUCTS || prev.some((item) => item.id === product.id)
                  ? prev
                  : [...prev, { id: product.id, name: product.name }],
              )
            }
            isDisabled={(product) =>
              product.isActive === false || chosen(product) || products.length >= MAX_PRODUCTS
            }
            note={(product) =>
              product.isActive === false ? "Not on sale" : chosen(product) ? "Added" : "Add"
            }
          />
          {products.length > 0 && (
            <ul className="mt-3 space-y-2">
              {products.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 pl-4"
                >
                  <span className="min-w-0 break-words py-2 font-body text-sm text-ibd-dark">
                    {product.name}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setProducts((prev) => prev.filter((item) => item.id !== product.id))
                    }
                    aria-label={`Remove ${product.name}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {error && (
          <p role="alert" className="font-body text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 w-full rounded-xl bg-ibd-navy px-5 py-2.5 font-body text-sm font-bold text-white hover:bg-ibd-dark disabled:opacity-50 sm:w-auto"
        >
          {busy ? "Making the link…" : "Create review link"}
        </button>
      </form>
    </section>
  );
}
