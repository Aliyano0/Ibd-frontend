# 063 — Progress: review tokens out of Sentry traces (storefront)

Spec: [063-sentry-trace-scrub.md](./063-sentry-trace-scrub.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Span and envelope scrub | `scrubReviewTokenFromSpan`, `scrubReviewTokenFromEnvelope`, three configs | ✅ built | 2026-12-08 | 8 new unit cases; checked through the real SDK with a recording transport: the token leaves the SDK without the change and does not with it. Production build shows no `beforeSendTransaction` notice (TEST-CASES §3) |
| 2. Release | Push, CI, Vercel | ⬜ | | Owner's word; storefront only, no backend change |
