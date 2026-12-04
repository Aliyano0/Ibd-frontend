/**
 * "Email me my saved checkout" (Spec 040 §7): lets a signed-out shopper pull up a saved checkout without waiting
 * for the automatic reminder. Shown on the checkout gate, and on an empty cart while the gate is on (spec 055):
 * on a new device the cart is empty, and checkout would only bounce back to it.
 */
"use client";

import { useState } from "react";
import { sendDraftLink } from "@/app/actions/draftOrders";

/** Deliberately generic: it must not tell whether a saved checkout exists for the address. */
const SENT = "If a saved checkout exists for that address, we've emailed you a link.";

export function SavedCheckoutLink({ className = "" }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || !email.trim()) return;

    setSending(true);
    setMessage("");
    try {
      const response = await sendDraftLink(email.trim());
      setMessage(response.message || SENT);
    } catch {
      setMessage(SENT);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-5 ${className}`}>
      <p className="font-body font-bold text-sm text-ibd-dark">Saved a checkout earlier?</p>
      <p className="font-body text-xs text-gray-500 mt-1 mb-3">
        Enter the email you used and we&apos;ll send you a link to pick up where you left off.
      </p>

      <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Email for your saved checkout"
          placeholder="you@example.com"
          required
          disabled={sending}
          className="min-w-0 flex-1 px-4 py-2.5 border border-gray-200 rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={sending || email.trim().length === 0}
          className="min-h-11 px-5 py-2.5 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {sending ? "Sending…" : "Email Me My Link"}
        </button>
      </form>

      {message && (
        <p role="status" className="font-body text-xs text-gray-600 mt-3">
          {message}
        </p>
      )}
    </div>
  );
}
