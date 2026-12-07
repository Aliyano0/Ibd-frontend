# 063 — Test cases: review tokens out of Sentry traces

Spec: [063-sentry-trace-scrub.md](./063-sentry-trace-scrub.md)

## 1. Unit (`tests/unit/sentry-privacy.test.ts`)

| ID | Case | Expected | Result |
|---|---|---|---|
| S-1 | Event URL and transaction (existing) | token replaced | ✅ |
| S-2 | Span name and every string attribute hold a review URL | all become `/review/[token]` | ✅ |
| S-3 | Route pattern, numbers and `sentry.source` attributes | unchanged | ✅ |
| S-4 | Attribute given as `{ value, type }`; several tokens in one string | all replaced | ✅ |
| S-5 | Span for another page; span without attributes | unchanged; no error; never dropped | ✅ |
| S-6 | Envelope trace header with `transaction: "GET /review/<token>"` | replaced in place, other fields kept | ✅ |
| S-7 | Envelope without a trace header, about another page, or of an unknown shape | unchanged, no throw | ✅ |

## 2. Through the real SDK (session scratchpad script, nothing is sent: a recording transport)

Real `Sentry.init` with `tracesSampleRate: 1`, a root span named `GET /review/<token>` with `url.full` and `url.path`
attributes and a child span with `http.url`. Run for root span sources `custom` and `url`.

| Setup | Token in what leaves the SDK |
|---|---|
| No scrub (before this change) | **yes**: span name, attributes and `trace.transaction` of the envelope header |
| `beforeSendSpan` only | **yes**: `trace.transaction` of the envelope header still carried it (found by this run) |
| `beforeSendSpan` and the `beforeEnvelope` hook (this change) | **no**; `/review/[token]` present instead |

## 3. Build and gates

- Typecheck, lint on the changed files, Prettier: clean.
- Production build: the "`beforeSendTransaction` and `ignoreTransactions` are ignored" notice no longer appears in the server log of a request.
- Not checked: Sentry's own dashboard (no Sentry access here; events from local runs are blocked on purpose).
