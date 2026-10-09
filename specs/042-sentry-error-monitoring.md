# 042 — Sentry error monitoring (frontend)

**Date:** 2026-10-09 · **Related:** backend spec 042/043 (Grafana Cloud monitoring)

## Goal
Capture browser, server-action and edge errors in Sentry (org `iqbal-book-depot`, project `ibd-frontend`, region DE).
Backend metrics/alerts stay in Grafana Cloud; this spec covers the frontend only.

## What was added
- `@sentry/nextjs` ^11 (via `npx @sentry/wizard@latest -i nextjs`).
- `instrumentation-client.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `instrumentation.ts`, `app/global-error.tsx`.
- `next.config.ts` wrapped in `withSentryConfig` with source-map upload. **No tunnel route** (see Decisions).

## Decisions
- **No tunnel route (reversed 2026-10-09).** The wizard's `tunnelRoute: "/monitoring"` made every event log `MaxListenersExceededWarning: 11 close listeners added to [ServerResponse]` under `npm start`. The tunnel was removed; the browser now posts to Sentry directly.
- **CSP:** `connect-src` gains Sentry's **exact** ingest host (`SENTRY_INGEST_ORIGIN` in `lib/csp.ts`, `https://o4512002683437056.ingest.de.sentry.io`), not a wildcard, preserving the standing "no `*` in connect-src" invariant. Tradeoff: ad-blockers can drop client reports. Changing the Sentry project/region requires changing that constant.
- **Production only** (`enabled: NODE_ENV === "production"`); `tracesSampleRate` lowered from the wizard's 1 to **0.1**.
- **No Session Replay, no logs.** Checkout pages hold card/address entry; replay is off by design.
- Wizard `dataCollection` defaults kept: no user info, no request bodies, no cookies/IP-like headers.
- The wizard's example page and API route were removed.
- DSN is public by design and committed. The **auth token is secret**: `SENTRY_AUTH_TOKEN` lives in `.env.local` (gitignored) and must also be set in Vercel (Production + Preview) or source maps are not uploaded.

## Deploy checklist
1. Vercel env: `SENTRY_AUTH_TOKEN` (build-time, not `NEXT_PUBLIC_`), plus `NEXT_PUBLIC_XPAY_MODE=test`.
2. After deploy, trigger one deliberate error and confirm the issue appears with a readable (source-mapped) stack.
3. In Sentry, add an alert rule (new issue → email) and set an inbound-filter for localhost.
