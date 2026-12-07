/**
 * Spec 053 §3 — a review-invite token is private. Sentry records request URLs and router
 * transitions, so replace the path segment before any event leaves the browser or server.
 */
export const scrubReviewToken = <T extends { request?: { url?: string }; transaction?: string }>(
  event: T,
): T => {
  if (event.request?.url) {
    event.request.url = event.request.url.replace(/\/review\/[^/?#]+/, "/review/[token]");
  }
  if (event.transaction) {
    event.transaction = event.transaction.replace(/\/review\/[^/?#]+/, "/review/[token]");
  }
  return event;
};

const REVIEW_TOKEN_SEGMENT = /\/review\/[^/?#\s]+/g;
const redact = (text: string): string => text.replace(REVIEW_TOKEN_SEGMENT, "/review/[token]");

/**
 * The same rule for spans (`beforeSendSpan`). Sentry 11 streams spans and produces no transaction events, so
 * `beforeSendTransaction` never runs. A span names the request ("GET /review/<token>") and holds its URL in
 * attributes whose names vary (`url.full`, `url.path`, `http.target`, …), so every string attribute is scanned, and
 * an attribute given as `{ value }` is read too. A span is never dropped here (`beforeSendSpan` cannot drop one).
 */
export const scrubReviewTokenFromSpan = <
  T extends { name: string; attributes?: Record<string, unknown> },
>(
  span: T,
): T => {
  span.name = redact(span.name);
  for (const [key, value] of Object.entries(span.attributes ?? {})) {
    if (typeof value === "string") {
      span.attributes![key] = redact(value);
    } else if (
      value &&
      typeof value === "object" &&
      typeof (value as { value?: unknown }).value === "string"
    ) {
      (value as { value: string }).value = redact((value as { value: string }).value);
    }
  }
  return span;
};

/**
 * The envelope header of a trace carries the request name too (`trace.transaction`, Sentry's dynamic sampling
 * context), copied from the root span when it starts, so `beforeSendSpan` cannot reach it. `client.on("beforeEnvelope")`
 * sees the envelope just before it is sent and may change it in place.
 */
export const scrubReviewTokenFromEnvelope = (envelope: unknown): void => {
  const header = Array.isArray(envelope)
    ? (envelope[0] as { trace?: Record<string, unknown> })
    : null;
  const trace = header?.trace;
  if (!trace || typeof trace !== "object") return;
  for (const [key, value] of Object.entries(trace)) {
    if (typeof value === "string") trace[key] = redact(value);
  }
};
