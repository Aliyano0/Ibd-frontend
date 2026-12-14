// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import {
  scrubReviewToken,
  scrubReviewTokenFromEnvelope,
  scrubReviewTokenFromSpan,
} from "@/lib/sentryPrivacy";
import { isLocalServer } from "@/lib/sentryNoise";

Sentry.init({
  dsn: "https://3bf714770fb1481245735622cf8337b2@o4512002683437056.ingest.de.sentry.io/4512002739470416",

  // Spec 053 §3 — never send a private review token in a URL to Sentry.
  beforeSend: (event) => scrubReviewToken(event),
  // Sentry 11 sends spans, not transactions: `beforeSendTransaction` would never run (spec 063).
  beforeSendSpan: (span) => scrubReviewTokenFromSpan(span),

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 0.1,

  // Nothing from development, nor from a production build run on a developer's computer (lib/sentryNoise.ts).
  enabled:
    process.env.NODE_ENV === "production" &&
    !isLocalServer({
      AUTH_URL: process.env.AUTH_URL,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    }),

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
