// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import {
  scrubReviewToken,
  scrubReviewTokenFromEnvelope,
  scrubReviewTokenFromSpan,
} from "@/lib/sentryPrivacy";

Sentry.init({
  dsn: "https://3bf714770fb1481245735622cf8337b2@o4512002683437056.ingest.de.sentry.io/4512002739470416",

  // Spec 053 §3 — never send a private review token in a URL to Sentry.
  beforeSend: (event) => scrubReviewToken(event),
  // Sentry 11 sends spans, not transactions: `beforeSendTransaction` would never run (spec 063).
  beforeSendSpan: (span) => scrubReviewTokenFromSpan(span),

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 0.1,

  // Errors from local development and preview builds would only add noise.
  enabled: process.env.NODE_ENV === "production",

  // Turns off collection of data that could identify users. Adjust per category:
  // https://docs.sentry.io/platforms/javascript/configuration/options/#dataCollection
  dataCollection: {
    userInfo: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    httpBodies: [],
    httpHeaders: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    cookies: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
  },
});

// The trace header of an envelope names the request too; `beforeSendSpan` cannot reach it (spec 063).
Sentry.getClient()?.on("beforeEnvelope", scrubReviewTokenFromEnvelope);

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
