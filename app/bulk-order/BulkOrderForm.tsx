"use client";

import { useId, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { CheckCircle2 } from "lucide-react";
import { submitInquiry, type InquiryType } from "@/app/actions/inquiries";
import { WHATSAPP_MESSAGES, whatsAppUrl } from "@/lib/whatsapp";
import { trackPixel } from "@/lib/metaPixel";

type Fields = "name" | "phone" | "email" | "message" | "quantity" | "deliveryArea";
type Errors = Partial<Record<Fields, string>>;

const TYPES: ReadonlyArray<{ id: InquiryType; label: string; hint: string; placeholder: string }> =
  [
    {
      id: "BULK_ORDER",
      label: "Bulk order",
      hint: "Items and quantities you need",
      placeholder: "e.g. 50 reams of A4 paper, 20 registers, 10 boxes of pens",
    },
    {
      id: "SCHOOL_LIST",
      label: "School list",
      hint: "School, class, and what is on the list",
      placeholder: "e.g. Class 5, Beaconhouse Landhi. I will send the list on WhatsApp.",
    },
  ];

/** Same rules as the backend (spec 045) so most mistakes are caught before a request is sent. */
function validate(v: Record<Fields, string>): Errors {
  const errors: Errors = {};
  if (v.name.trim().length < 2) errors.name = "Please enter your name";
  const digits = v.phone.replace(/[\s\-().+]/g, "");
  if (!/^\d{10,15}$/.test(digits)) errors.phone = "Please enter a valid phone number";
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    errors.email = "Please enter a valid email address";
  if (v.message.trim().length < 10)
    errors.message = "Please tell us a little more about what you need";
  return errors;
}

const inputClass =
  "font-body w-full rounded-xl border bg-white px-4 py-3 text-base text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/30 focus:border-ibd-navy";

export default function BulkOrderForm({ initialType }: { initialType: InquiryType }) {
  const uid = useId();
  const [type, setType] = useState<InquiryType>(initialType);
  const [values, setValues] = useState<Record<Fields, string>>({
    name: "",
    phone: "",
    email: "",
    message: "",
    quantity: "",
    deliveryArea: "",
  });
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const current = TYPES.find((t) => t.id === type)!;
  const set = (field: Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setFormError(null);

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError("Please check the highlighted fields.");
      document.getElementById(`${uid}-${Object.keys(found)[0]}`)?.focus();
      return;
    }

    setSending(true);
    try {
      const result = await submitInquiry({
        type,
        name: values.name,
        phone: values.phone,
        email: values.email,
        message: values.message,
        quantity: values.quantity,
        deliveryArea: values.deliveryArea,
        website: honeypot,
      });
      if (result.success) {
        trackPixel("Lead", { content_category: type });
        setDone(result.message);
      } else {
        setErrors((result.fieldErrors ?? {}) as Errors);
        setFormError(result.message);
      }
    } catch (error) {
      console.error("[BulkOrder] No answer:", error);
      setFormError(
        "We could not send your request. Check your connection and try again, or message us on WhatsApp.",
      );
    } finally {
      setSending(false);
    }
  }

  const waMessage = type === "BULK_ORDER" ? WHATSAPP_MESSAGES.bulk : WHATSAPP_MESSAGES.schoolList;

  if (done) {
    return (
      <div role="status" className="rounded-3xl bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-ibd-sage" aria-hidden="true" />
        <h2 className="font-heading mb-2 text-2xl text-ibd-dark">Request received</h2>
        <p className="font-body mx-auto mb-6 max-w-md text-gray-600">{done}</p>
        <a
          href={whatsAppUrl(waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-body inline-flex min-h-11 items-center gap-2 rounded-full bg-ibd-whatsapp px-6 text-sm font-semibold text-white hover:brightness-110"
        >
          <FaWhatsapp className="h-5 w-5" aria-hidden="true" />
          Want a faster reply? Message us on WhatsApp
        </a>
      </div>
    );
  }

  const field = (id: Fields, label: string, el: React.ReactNode, optional = false) => (
    <div>
      <label
        htmlFor={`${uid}-${id}`}
        className="font-body mb-1.5 block text-sm font-bold text-ibd-dark"
      >
        {label} {optional && <span className="font-normal text-gray-500">(optional)</span>}
      </label>
      {el}
      {errors[id] && (
        <p id={`${uid}-${id}-error`} className="font-body mt-1.5 text-sm text-ibd-clay-dark">
          {errors[id]}
        </p>
      )}
    </div>
  );

  const props = (id: Fields) => ({
    id: `${uid}-${id}`,
    value: values[id],
    onChange: set(id),
    "aria-invalid": errors[id] ? (true as const) : undefined,
    "aria-describedby": errors[id] ? `${uid}-${id}-error` : undefined,
    className: `${inputClass} ${errors[id] ? "border-ibd-clay" : "border-gray-300"}`,
    disabled: sending,
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-5 rounded-3xl bg-white p-6 shadow-sm md:p-8"
    >
      <fieldset>
        <legend className="font-body mb-2 text-sm font-bold text-ibd-dark">
          What is this for?
        </legend>
        <div className="flex gap-2" role="radiogroup">
          {TYPES.map((t) => (
            <label
              key={t.id}
              className={`font-body flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full border px-4 text-sm font-semibold transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ibd-navy ${
                type === t.id
                  ? "border-ibd-navy bg-ibd-navy text-white"
                  : "border-gray-300 bg-white text-ibd-dark hover:border-ibd-navy"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={t.id}
                checked={type === t.id}
                onChange={() => setType(t.id)}
                className="sr-only"
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      {field(
        "name",
        "Your name",
        <input {...props("name")} type="text" autoComplete="name" maxLength={100} />,
      )}
      {field(
        "phone",
        "WhatsApp / phone number",
        <input
          {...props("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="03xx xxxxxxx"
        />,
      )}
      {field(
        "email",
        "Email",
        <input
          {...props("email")}
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
        />,
        true,
      )}
      {field(
        "message",
        current.hint,
        <textarea
          {...props("message")}
          rows={4}
          maxLength={2000}
          placeholder={current.placeholder}
        />,
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        {field(
          "quantity",
          "Approx. quantity",
          <input {...props("quantity")} type="text" maxLength={100} placeholder="e.g. 50 reams" />,
          true,
        )}
        {field(
          "deliveryArea",
          "Delivery area",
          <input
            {...props("deliveryArea")}
            type="text"
            maxLength={150}
            placeholder="e.g. Landhi, Karachi"
          />,
          true,
        )}
      </div>

      {/* Honeypot: invisible to people, tempting to bots. Anything typed here is discarded server-side. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </label>
      </div>

      <div aria-live="polite">
        {formError && (
          <p
            role="alert"
            className="font-body rounded-xl bg-ibd-clay-soft px-4 py-3 text-sm text-ibd-clay-dark"
          >
            {formError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={sending}
          className="btn-primary min-h-12 flex-1 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:px-10"
        >
          {sending ? "Sending…" : "Send request"}
        </button>
        <a
          href={whatsAppUrl(waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-body inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-ibd-whatsapp px-6 text-sm font-semibold text-ibd-whatsapp hover:bg-ibd-whatsapp hover:text-white"
        >
          <FaWhatsapp className="h-5 w-5" aria-hidden="true" />
          Or use WhatsApp
        </a>
      </div>
      <p className="font-body text-xs text-gray-500">
        We only use your details to reply to this request.
      </p>
    </form>
  );
}
