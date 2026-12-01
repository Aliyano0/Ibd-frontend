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
