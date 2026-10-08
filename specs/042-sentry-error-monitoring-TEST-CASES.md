# 042 — Test cases: Sentry error monitoring

| # | Case | Expected |
|---|------|----------|
| 1 | `npm run build` | Succeeds; Proxy listed; no Sentry errors |
| 2 | `proxy.ts` matcher | `/monitoring` is excluded; `/products` still matched |
| 3 | Production, throw in a client component | Issue appears in Sentry within a minute, stack source-mapped |
| 4 | Production, throw in a server action | Issue appears with route context |
| 5 | Browser console on checkout | No CSP violation for the tunnel POST to `/monitoring` |
| 6 | Ad-blocker enabled | Error still delivered (tunnel) |
| 7 | `npm run dev` | No events sent (disabled outside production) |
| 8 | Event payload | No cookies, no request bodies, no user email/IP |
| 9 | Vercel build without `SENTRY_AUTH_TOKEN` | Build succeeds; source maps not uploaded (warning) |
