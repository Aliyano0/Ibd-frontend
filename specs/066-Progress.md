# 066: Progress — Sentry reports only the shop's own errors

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Filter | `lib/sentryNoise.ts`, three Sentry configs | ✅ built | 2026-12-14 | The first rule passed its unit tests but failed in a real browser (Sentry's timer wrapper); corrected |
| 2. Release | Push, CI, Vercel | ✅ | 2026-12-14 | Storefront only |
