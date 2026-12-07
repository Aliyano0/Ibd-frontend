# 063 — Review tokens out of Sentry traces (storefront)

**Status:** built 2026-12-08 on branch `fix/sentry-span-scrub`, not released. State in [063-Progress.md](./063-Progress.md), checks in [063-sentry-trace-scrub-TEST-CASES.md](./063-sentry-trace-scrub-TEST-CASES.md). Follows spec 053 §3 (review links are private) and spec 042 (Sentry).

## 1. Fault

`@sentry/nextjs` 11 streams spans and produces **no transaction events**. Every runtime log line carried the notice
"`beforeSendTransaction` and `ignoreTransactions` are ignored with `traceLifecycle: 'stream'`". The three Sentry
configs used `beforeSendTransaction` to replace the private token of `/review/<token>` with `/review/[token]`, so for
traces (sampled at 10 %) that scrub **no longer ran**. Error reports were not affected (`beforeSend` still runs).

## 2. Change

- `lib/sentryPrivacy.ts`
  - `scrubReviewTokenFromSpan` for `beforeSendSpan`: the span name and every string attribute (a span names the request
    and holds the URL in attributes such as `url.full`, `url.path`, `http.target`; an attribute given as `{ value }` is read too).
  - `scrubReviewTokenFromEnvelope`: the envelope header of a trace carries the request name too (`trace.transaction`,
    Sentry's dynamic sampling context), copied from the root span when it starts, so `beforeSendSpan` cannot reach it.
    Registered with `client.on("beforeEnvelope", …)`, which sees the envelope just before it is sent.
- `sentry.server.config.ts`, `sentry.edge.config.ts`, `instrumentation-client.ts`: `beforeSendTransaction` replaced by
  `beforeSendSpan`, and the envelope hook registered after `init`.
- `beforeSend` (errors) is unchanged.

Sentry's own migration guide (v10 to v11, "Replacing `beforeSendTransaction`") names `beforeSendSpan` as the place for scrubbing;
it cannot drop spans, and nothing here drops one.

## 3. Not changed

Sample rate, `enabled`, `dataCollection` and the tunnel stay as they were. `traceLifecycle: 'static'` was not chosen:
it would bring back transactions but turn off the streamed format Sentry 11 now defaults to.
